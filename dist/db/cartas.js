"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.abrirCarta = abrirCarta;
const mongoose_1 = require("mongoose");
const Carta = (0, mongoose_1.model)('CartaPaiNatal', new mongoose_1.Schema({
    _id: { type: String, required: true },
    membro: { type: String, required: true },
    referencia: { type: String, required: true },
    presente: { type: String, required: true },
    texto: { type: String, required: true },
    estado: { type: String, enum: ['pendente', 'a-enviar', 'enviada'], required: true },
    mensagem: String,
}));
function abrirCarta(servidor, membro) {
    const filtro = { _id: `${servidor}:${membro}` };
    return {
        consultar: () => Carta.findById(filtro._id).lean(),
        async guardar(referencia, presente, texto) {
            // O ID único faz com que apenas o primeiro formulário aceite possa guardar uma carta.
            try {
                const resultado = await Carta.updateOne(filtro, { $setOnInsert: { membro, referencia, presente, texto, estado: 'pendente' } }, { upsert: true });
                return resultado.upsertedCount === 1;
            }
            catch (erro) {
                if (erro.code === 11000)
                    return false;
                throw erro;
            }
        },
        reservarEnvio: () => Carta.findOneAndUpdate({ ...filtro, estado: 'pendente' }, { $set: { estado: 'a-enviar' } }, { returnDocument: 'after' }).lean(),
        reabrirEnvio: () => Carta.updateOne({ ...filtro, estado: 'a-enviar' }, { $set: { estado: 'pendente' } }),
        confirmarEnvio: (mensagem) => Carta.updateOne({ ...filtro, estado: 'a-enviar' }, { $set: { estado: 'enviada', mensagem } }),
    };
}
