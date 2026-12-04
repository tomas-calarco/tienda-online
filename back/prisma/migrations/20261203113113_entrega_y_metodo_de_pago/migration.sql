-- CreateEnum
CREATE TYPE "Entrega" AS ENUM ('envio', 'retiro');

-- CreateEnum
CREATE TYPE "MetodoPago" AS ENUM ('mercadopago', 'tarjeta', 'transferencia');

-- AlterTable
ALTER TABLE "Pedido" ADD COLUMN     "entrega" "Entrega" NOT NULL DEFAULT 'envio',
ADD COLUMN     "metodoPago" "MetodoPago",
ALTER COLUMN "direccion" SET DEFAULT '';
