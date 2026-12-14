import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // caminhos relativos: funciona em qualquer endereço, como nstelluto.github.io/atelie-beads/
  base: './',
  plugins: [
    react(),
    // o app carrega o motor da IA de public/ia: esta cópia que o pacote gera não é usada
    { name: 'sem-wasm-duplicado', generateBundle(_, saida) { for (const nome in saida) if (nome.endsWith('.wasm')) delete saida[nome] } },
  ],
})
