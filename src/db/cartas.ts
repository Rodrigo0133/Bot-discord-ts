import { model, Schema } from 'mongoose';

const Carta = model('CartaPaiNatal', new Schema({
  _id: { type: String, required: true },
  membro: { type: String, required: true },
  referencia: { type: String, required: true },
  presente: { type: String, required: true },
  texto: { type: String, required: true },
  estado: { type: String, enum: ['pendente', 'a-enviar', 'enviada'], required: true },
  mensagem: String,
}));

export function abrirCarta(servidor: string, membro: string) {
  const filtro = { _id: `${servidor}:${membro}` };

  return {
    consultar: () => Carta.findById(filtro._id).lean(),

    async guardar(referencia: string, presente: string, texto: string) {
      // O ID único faz com que apenas o primeiro formulário aceite possa guardar uma carta.
      try {
        const resultado = await Carta.updateOne(filtro,
          { $setOnInsert: { membro, referencia, presente, texto, estado: 'pendente' } }, { upsert: true });
        return resultado.upsertedCount === 1;
      } catch (erro) {
        if ((erro as { code?: number }).code === 11000) return false;
        throw erro;
      }
    },

    reservarEnvio: () => Carta.findOneAndUpdate({ ...filtro, estado: 'pendente' },
      { $set: { estado: 'a-enviar' } }, { returnDocument: 'after' }).lean(),

    reabrirEnvio: () => Carta.updateOne({ ...filtro, estado: 'a-enviar' }, { $set: { estado: 'pendente' } }),

    confirmarEnvio: (mensagem: string) => Carta.updateOne({ ...filtro, estado: 'a-enviar' },
      { $set: { estado: 'enviada', mensagem } }),
  };
}
