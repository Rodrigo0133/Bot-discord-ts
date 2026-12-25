"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ligarBaseDados = ligarBaseDados;
exports.desligarBaseDados = desligarBaseDados;
const mongoose_1 = __importDefault(require("mongoose"));
async function ligarBaseDados() {
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/bot-natal';
    await mongoose_1.default.connect(uri);
}
function desligarBaseDados() {
    return mongoose_1.default.disconnect();
}
