-- Las fotos pasan de ser solo direcciones a { url, alt }: cada foto lleva su texto alternativo.
-- Se pasan las fotos que ya había (con alt vacío) para no perder nada.
ALTER TABLE "Producto" ADD COLUMN "fotos_nuevas" JSONB NOT NULL DEFAULT '[]';

UPDATE "Producto"
SET "fotos_nuevas" = COALESCE(
  (SELECT jsonb_agg(jsonb_build_object('url', u, 'alt', '')) FROM unnest("fotos") AS u),
  '[]'::jsonb
);

ALTER TABLE "Producto" DROP COLUMN "fotos";
ALTER TABLE "Producto" RENAME COLUMN "fotos_nuevas" TO "fotos";
