# 1. Start from a lightweight Node.js 20 image
FROM node:20-alpine

# 2. Set the working directory inside the container
WORKDIR /app

# 3. Copy package files first (for better build caching)
COPY package*.json ./

# 4. Install dependencies
RUN npm install

# 5. Copy Prisma schema and generate the Prisma client
COPY prisma ./prisma
RUN npx prisma generate

# 6. Copy the rest of your source code
COPY . .

# 7. Document the port your Express app listens on
EXPOSE 5000

# 8. Start the server when the container runs
CMD ["node", "src/index.js"]
