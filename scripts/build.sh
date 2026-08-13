#!/usr/bin/env bash
# ==============================================================================
# FalaBaixo: Script Unificado de Build e Empacotamento
# ==============================================================================
set -e

echo "🎙️ [FalaBaixo] Iniciando pipeline de build de produção..."

# 1. Instalação e verificação de dependências
npm install

# 2. Execução dos testes
echo "🧪 [FalaBaixo] Executando testes do frontend..."
npm test

echo "🦀 [FalaBaixo] Executando testes do backend Rust..."
(cd src-tauri && cargo test)

# 3. Compilação dos bundles Vite
echo "📦 [FalaBaixo] Compilando assets do Vite..."
npm run build

# 4. Compilação do executável Tauri
echo "🚀 [FalaBaixo] Empacotando aplicação desktop..."
npm run tauri build

echo "✅ [FalaBaixo] Build de produção concluído com sucesso!"
