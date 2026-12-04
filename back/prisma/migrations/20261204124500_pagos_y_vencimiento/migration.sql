-- Estado nuevo "en preparación" (entre pagado y enviado / listo para retirar)
ALTER TYPE "EstadoPedido" ADD VALUE 'en_preparacion' BEFORE 'enviado';

-- Datos de pago y vencimiento del pedido (todos opcionales: los pedidos viejos quedan igual)
ALTER TABLE "Pedido" ADD COLUMN "venceEl" TIMESTAMP(3),
ADD COLUMN "mpPreferenciaId" TEXT,
ADD COLUMN "mpPagoId" TEXT,
ADD COLUMN "origen" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Pedido_mpPagoId_key" ON "Pedido"("mpPagoId");

-- CreateIndex
CREATE INDEX "Pedido_estado_venceEl_idx" ON "Pedido"("estado", "venceEl");

-- CreateIndex
CREATE INDEX "Pedido_origen_creado_idx" ON "Pedido"("origen", "creado");
