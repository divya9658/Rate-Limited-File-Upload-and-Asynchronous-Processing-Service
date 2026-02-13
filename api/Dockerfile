FROM node:18
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
# Create uploads directory
RUN mkdir -p uploads
EXPOSE 8000
CMD ["node", "index.js"]