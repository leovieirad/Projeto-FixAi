FROM node:24-alpine

WORKDIR /app

# Instala as dependencias antes de copiar o codigo, para o Docker
# reaproveitar essa camada quando so o codigo muda.
COPY package.json package-lock.json* ./
RUN npm install

COPY . .

EXPOSE 5173

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]
