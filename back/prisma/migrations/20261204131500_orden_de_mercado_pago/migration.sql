-- Con la API de Orders guardamos el id de la orden (antes: el de la preferencia). La columna estaba vacía.
ALTER TABLE "Pedido" RENAME COLUMN "mpPreferenciaId" TO "mpOrdenId";
