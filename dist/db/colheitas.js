"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adicionarCenouras = adicionarCenouras;
exports.consultarMissaoDiaria = consultarMissaoDiaria;
exports.registarProgressoMissao = registarProgressoMissao;
exports.abrirColheitas = abrirColheitas;
exports.consultarSaldos = consultarSaldos;
exports.comprarBoost = comprarBoost;
exports.alimentarRena = alimentarRena;
exports.consultarRena = consultarRena;
exports.abrirConversoes = abrirConversoes;
exports.abrirCompraCargo = abrirCompraCargo;
const mongoose_1 = require("mongoose");
const missoes_diarias_1 = require("../missoes-diarias");
const regras_1 = require("../regras");
const compraCargo = new mongoose_1.Schema({
    id: { type: String, required: true },
    emEntrega: { type: Boolean, required: true },
}, { _id: false });
const conversaoPendente = new mongoose_1.Schema({
    id: { type: String, required: true },
    dia: { type: String, required: true },
    quantidade: { type: Number, required: true },
    estado: { type: String, enum: ['reservada', 'a-debitar', 'debitada'], required: true },
    expira: Date,
}, { _id: false });
const conversoesMembro = new mongoose_1.Schema({
    dia: String,
    usadas: Number,
    ultimoId: String,
    pendente: conversaoPendente,
}, { _id: false });
const missaoDiaria = new mongoose_1.Schema({
    dia: { type: String, required: true },
    progresso: { type: Number, required: true },
    feita: { type: Boolean, required: true },
    marcas: [String],
    ate: Number,
}, { _id: false });
const Plantacao = (0, mongoose_1.model)('PlantacaoNatal', new mongoose_1.Schema({
    _id: { type: String, required: true },
    aberta: String,
    recolheram: [String],
    saldos: { type: Map, of: Number },
    totalGanho: { type: Map, of: Number },
    comprasCargos: { type: Map, of: compraCargo },
    boostsCenouras: { type: Map, of: Boolean },
    boostsConversao: { type: Map, of: Boolean },
    conversoes: { type: Map, of: conversoesMembro },
    cenourasRena: { type: Map, of: Number },
    missoesDiarias: { type: Map, of: missaoDiaria },
}));
function calcularCredito(membro, quantidade) {
    const saldo = `saldos.${membro}`;
    const total = `totalGanho.${membro}`;
    const saldoAnterior = { $ifNull: [`$${saldo}`, 0] };
    // Nos registos antigos, o saldo também representava o total ganho.
    const ganhoAnterior = { $ifNull: [`$${total}`, saldoAnterior] };
    const campos = {
        [saldo]: { $add: [saldoAnterior, quantidade] },
        [total]: { $add: [ganhoAnterior, quantidade] },
    };
    const dentroDoLimite = {
        $and: Object.values(campos).map(valor => ({ $lte: [valor, Number.MAX_SAFE_INTEGER] })),
    };
    return { campos, dentroDoLimite };
}
async function adicionarCenouras(canal, membro, quantidade) {
    const { campos, dentroDoLimite } = calcularCredito(membro, quantidade);
    const resultado = await Plantacao.updateOne({ _id: canal, $expr: dentroDoLimite }, [{ $set: campos }], { updatePipeline: true });
    return resultado.modifiedCount === 1;
}
function chaveMissao(membro, dia) {
    // Conserva as duas últimas posições diárias para fechar intervalos que cruzam as 08:00.
    const numeroDia = Math.floor(Date.parse(dia) / 86_400_000);
    return `${membro}:${numeroDia % 2}`;
}
async function consultarMissaoDiaria(canal, membro, dia) {
    const chave = chaveMissao(membro, dia);
    const plantacao = await Plantacao.findById(canal, { [`missoesDiarias.${chave}`]: 1 });
    const estado = plantacao?.missoesDiarias?.get(chave);
    return estado?.dia === dia ? { progresso: estado.progresso, feita: estado.feita } : { progresso: 0, feita: false };
}
async function registarProgressoMissao(canal, membro, dia, tipo, atividade) {
    if ((0, missoes_diarias_1.missaoDoMembro)(membro, dia) !== tipo)
        return false;
    const registo = `missoesDiarias.${chaveMissao(membro, dia)}`;
    const mesmoDia = { $eq: [`$${registo}.dia`, dia] };
    const anterior = { $cond: [mesmoDia, `$${registo}.progresso`, 0] };
    const marcas = { $cond: [mesmoDia, { $ifNull: [`$${registo}.marcas`, []] }, []] };
    const ate = { $cond: [mesmoDia, { $ifNull: [`$${registo}.ate`, 0] }, 0] };
    const incremento = typeof atividade === 'string'
        ? { $cond: [{ $in: [atividade, marcas] }, 0, 1] }
        : { $max: [0, { $subtract: [atividade.fim, { $max: [atividade.inicio, ate] }] }] };
    const progresso = { $min: [missoes_diarias_1.missoes[tipo].meta, { $add: [anterior, incremento] }] };
    const feita = { $gte: [progresso, missoes_diarias_1.missoes[tipo].meta] };
    const { campos, dentroDoLimite } = calcularCredito(membro, missoes_diarias_1.premioMissao);
    const premio = Object.fromEntries(Object.entries(campos).map(([campo, valor]) => [campo,
        { $cond: [feita, valor, { $ifNull: [`$${campo}`, '$$REMOVE'] }] },
    ]));
    // Progresso, conclusão e crédito ficam na mesma escrita, mesmo com eventos simultâneos.
    const plantacao = await Plantacao.findOneAndUpdate({
        _id: canal,
        $or: [{ [`${registo}.dia`]: { $exists: false } }, { [`${registo}.dia`]: { $lt: dia } },
            { [`${registo}.dia`]: dia, [`${registo}.feita`]: { $ne: true } }],
        $expr: { $and: [{ $gt: [incremento, 0] }, { $or: [{ $not: [feita] }, dentroDoLimite] }] },
    }, [{ $set: {
                ...premio,
                [`${registo}.dia`]: dia,
                [`${registo}.progresso`]: progresso,
                [`${registo}.feita`]: feita,
                [`${registo}.marcas`]: typeof atividade === 'string' ? { $concatArrays: [marcas, [atividade]] } : [],
                [`${registo}.ate`]: typeof atividade === 'string' ? 0 : atividade.fim,
            } }], { updatePipeline: true, returnDocument: 'after', projection: { [`${registo}.feita`]: 1 } });
    return plantacao?.missoesDiarias?.get(chaveMissao(membro, dia))?.feita === true;
}
function abrirColheitas(canal) {
    return {
        async abrir(mensagem) {
            const anterior = await Plantacao.findOneAndUpdate({ _id: canal }, { $set: { aberta: mensagem, recolheram: [] } }, { upsert: true, returnDocument: 'before', projection: { aberta: 1, recolheram: 1 } }).lean();
            if (!anterior?.aberta)
                return;
            return {
                mensagem: anterior.aberta,
                vencedor: anterior.recolheram?.length === 1 ? anterior.recolheram[0] : undefined,
            };
        },
        async colher(mensagem, membro, cenouras) {
            // Só a primeira escrita encontra a lista vazia e credita o prémio.
            const colheita = { _id: canal, aberta: mensagem };
            const boost = `boostsCenouras.${membro}`;
            const comBoost = (0, regras_1.calcularCenourasComBoost)(cenouras, true);
            const quantidade = { $cond: [{ $eq: [`$${boost}`, true] }, comBoost, cenouras] };
            const { campos, dentroDoLimite } = calcularCredito(membro, quantidade);
            const anterior = await Plantacao.findOneAndUpdate({ ...colheita, recolheram: { $size: 0 }, $expr: dentroDoLimite }, [
                { $set: { ...campos, recolheram: [membro] } },
            ], { updatePipeline: true, returnDocument: 'before', projection: { [boost]: 1 } });
            if (anterior)
                return anterior.boostsCenouras?.get(membro) === true ? comBoost : cenouras;
            const atual = await Plantacao.findOne(colheita, { recolheram: 1 }).lean();
            if (!atual)
                return 'encerrada';
            if (atual.recolheram?.includes(membro))
                return 'repetida';
            return atual.recolheram?.length ? 'encerrada' : 'limite';
        },
    };
}
async function consultarSaldos(canal, membro) {
    const plantacao = await Plantacao.findById(canal, {
        saldos: 1, totalGanho: 1, [`boostsCenouras.${membro}`]: 1, [`boostsConversao.${membro}`]: 1,
    });
    return {
        saldos: plantacao?.saldos ?? new Map(),
        totais: plantacao?.totalGanho ?? new Map(),
        boosts: {
            cenouras: plantacao?.boostsCenouras?.get(membro) === true,
            conversao: plantacao?.boostsConversao?.get(membro) === true,
        },
    };
}
async function comprarBoost(canal, membro, tipo, preco) {
    const campo = tipo === 'cenouras' ? 'boostsCenouras' : 'boostsConversao';
    const boost = `${campo}.${membro}`;
    const saldo = `saldos.${membro}`;
    const total = `totalGanho.${membro}`;
    const resultado = await Plantacao.updateOne({ _id: canal, [saldo]: { $gte: preco }, [boost]: { $ne: true } }, [{ $set: {
                [saldo]: { $subtract: [`$${saldo}`, preco] },
                [total]: { $ifNull: [`$${total}`, `$${saldo}`] },
                [boost]: true,
            } }], { updatePipeline: true });
    if (resultado.modifiedCount === 1)
        return 'comprado';
    const jaTem = await Plantacao.exists({ _id: canal, [boost]: true });
    return jaTem ? 'ja-tem' : 'saldo';
}
async function alimentarRena(canal, membro, quantidade) {
    if (!Number.isSafeInteger(quantidade) || quantidade < 1)
        return false;
    const saldo = `saldos.${membro}`;
    const ganho = `totalGanho.${membro}`;
    const contribuicao = `cenourasRena.${membro}`;
    const novoTotal = { $add: [{ $ifNull: [`$${contribuicao}`, 0] }, quantidade] };
    const resultado = await Plantacao.updateOne({
        _id: canal,
        [saldo]: { $gte: quantidade },
        $expr: { $lte: [novoTotal, Number.MAX_SAFE_INTEGER] },
    }, [{ $set: {
                [saldo]: { $subtract: [`$${saldo}`, quantidade] },
                [ganho]: { $ifNull: [`$${ganho}`, `$${saldo}`] },
                [contribuicao]: novoTotal,
            } }], { updatePipeline: true });
    return resultado.modifiedCount === 1;
}
async function consultarRena(canal, membro) {
    const plantacao = await Plantacao.findById(canal, { [`saldos.${membro}`]: 1, cenourasRena: 1 });
    const saldo = plantacao?.saldos?.get(membro) ?? 0;
    const contribuicoes = plantacao?.cenourasRena;
    const comidas = contribuicoes?.get(membro) ?? 0;
    if (!contribuicoes || comidas === 0)
        return { saldo, comidas, posicao: null };
    let posicao = 1;
    for (const quantidade of contribuicoes.values()) {
        if (quantidade > comidas)
            posicao++;
    }
    return { saldo, comidas, posicao };
}
function abrirConversoes(canal, membro) {
    const registo = `conversoes.${membro}`;
    const pendente = `${registo}.pendente`;
    const boost = `boostsConversao.${membro}`;
    const filtro = { _id: canal };
    return {
        async consultar() {
            const plantacao = await Plantacao.findById(canal, { [registo]: 1, [boost]: 1 });
            return {
                registo: plantacao?.conversoes?.get(membro),
                limite: plantacao?.boostsConversao?.get(membro) ? 1500 : 1000,
            };
        },
        async reservar(id, dia, quantidade, agora) {
            const usadas = { $cond: [{ $eq: [`$${registo}.dia`, dia] }, `$${registo}.usadas`, 0] };
            const limite = { $cond: [{ $eq: [`$${boost}`, true] }, 1500, 1000] };
            const { dentroDoLimite } = calcularCredito(membro, quantidade);
            const resultado = await Plantacao.updateOne({
                ...filtro,
                $and: [
                    { $or: [{ [pendente]: { $exists: false } }, { [`${pendente}.estado`]: 'reservada', [`${pendente}.expira`]: { $lte: agora } }] },
                    { $or: [{ [`${registo}.ultimoId`]: { $exists: false } }, { [`${registo}.ultimoId`]: { $lt: id } }] },
                    { $or: [{ [`${registo}.dia`]: { $exists: false } }, { [`${registo}.dia`]: { $lte: dia } }] },
                ],
                $expr: { $and: [{ $lte: [{ $add: [usadas, quantidade] }, limite] }, dentroDoLimite] },
            }, { $set: { [pendente]: { id, dia, quantidade, estado: 'reservada', expira: new Date(agora.getTime() + 30_000) } } });
            return resultado.modifiedCount === 1;
        },
        async iniciarDebito(id) {
            const resultado = await Plantacao.updateOne({
                ...filtro, [`${pendente}.id`]: id, [`${pendente}.estado`]: 'reservada', [`${pendente}.expira`]: { $gt: new Date() },
            }, { $set: { [`${pendente}.estado`]: 'a-debitar' } });
            return resultado.modifiedCount === 1;
        },
        async cancelar(id, estado) {
            await Plantacao.updateOne({ ...filtro, [`${pendente}.id`]: id, [`${pendente}.estado`]: estado }, { $unset: { [pendente]: 1 } });
        },
        async confirmarDebito(id) {
            await Plantacao.updateOne({ ...filtro, [`${pendente}.id`]: id, [`${pendente}.estado`]: 'a-debitar' }, { $set: { [`${pendente}.estado`]: 'debitada' } });
        },
        async concluir(id) {
            const quantidade = { $ifNull: [`$${pendente}.quantidade`, 0] };
            const dia = `$${pendente}.dia`;
            const usadas = { $cond: [{ $eq: [`$${registo}.dia`, dia] }, `$${registo}.usadas`, 0] };
            const { campos, dentroDoLimite } = calcularCredito(membro, quantidade);
            const resultado = await Plantacao.updateOne({
                ...filtro, [`${pendente}.id`]: id, [`${pendente}.estado`]: 'debitada', $expr: dentroDoLimite,
            }, [{ $set: {
                        ...campos,
                        [`${registo}.dia`]: dia,
                        [`${registo}.usadas`]: { $add: [usadas, quantidade] },
                        [`${registo}.ultimoId`]: id,
                    } }, { $unset: pendente }], { updatePipeline: true });
            return resultado.modifiedCount === 1;
        },
    };
}
function abrirCompraCargo(canal, membro, artigo, preco) {
    const chave = `${membro}:${artigo}`;
    const compra = `comprasCargos.${chave}`;
    const saldo = `saldos.${membro}`;
    const total = `totalGanho.${membro}`;
    return {
        async consultar() {
            const plantacao = await Plantacao.findById(canal, { [compra]: 1 });
            return plantacao?.comprasCargos?.get(chave);
        },
        async reservar(id) {
            const resultado = await Plantacao.updateOne({ _id: canal, [saldo]: { $gte: preco }, [compra]: { $exists: false } }, [{ $set: {
                        [saldo]: { $subtract: [`$${saldo}`, preco] },
                        [total]: { $ifNull: [`$${total}`, `$${saldo}`] },
                        [compra]: { id, emEntrega: false },
                    } }], { updatePipeline: true });
            return resultado.modifiedCount === 1;
        },
        async cancelar(id) {
            const resultado = await Plantacao.updateOne({ _id: canal, [`${compra}.id`]: id, [`${compra}.emEntrega`]: false }, { $inc: { [saldo]: preco }, $unset: { [compra]: 1 } });
            return resultado.modifiedCount === 1;
        },
        async iniciarEntrega(id) {
            const resultado = await Plantacao.updateOne({ _id: canal, [`${compra}.id`]: id, [`${compra}.emEntrega`]: false }, { $set: { [`${compra}.emEntrega`]: true } });
            return resultado.modifiedCount === 1;
        },
        async concluir(id) {
            await Plantacao.updateOne({ _id: canal, [`${compra}.id`]: id }, { $unset: { [compra]: 1 } });
        },
    };
}
