# Use uma imagem base oficial do Node.js.
# '18-bullseye-slim' é uma boa escolha: Node.js 18, baseado em Debian Bullseye (leve e estável).
FROM node:18-bullseye-slim

# Crie um diretório de trabalho dentro do contêiner.
# Todos os comandos subsequentes (COPY, RUN, CMD) serão executados a partir deste diretório.
WORKDIR /app

# Copie os arquivos package.json e package-lock.json (ou yarn.lock) primeiro.
# Isso permite que o Docker utilize o cache de camadas: se as dependências não mudarem,
# ele não precisará reinstalá-las em cada build.
COPY package.json package-lock.json ./

# Instale as dependências Node.js.
# '--production' instala apenas as dependências de produção, reduzindo o tamanho da imagem.
RUN npm install --production

# Copie o restante do código da sua aplicação para o diretório de trabalho.
# Isso inclui todos os seus arquivos .js, .json, etc.
COPY . .

# Variável de ambiente PORT: O Cloud Run espera que sua aplicação escute na porta definida por esta variável.
# Se seu código Node.js já usa process.env.PORT, isso é perfeito.
# Caso contrário, certifique-se de que seu app escuta na porta 8080.
ENV PORT 8080
EXPOSE ${PORT} 
# Informa ao Docker que o contêiner escuta nesta porta.

# Comando para iniciar sua aplicação quando o contêiner for executado.
# Substitua 'seu-arquivo-principal.js' pelo nome do seu arquivo de entrada do backend (ex: server.js, app.js, index.js).
CMD ["node", "server.js"]