-- CreateEnum
CREATE TYPE "Coleccion" AS ENUM ('eslabones', 'esencial', 'brillo', 'ceremonia');

-- AlterTable
ALTER TABLE "Producto" ADD COLUMN     "coleccion" "Coleccion";
