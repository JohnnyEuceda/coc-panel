-- =============================================================================
-- COC Panel · Migración 004 · Volver a la paleta original de procesos
-- Fecha: 2026-11-28
-- Revierte la 003: los procesos que tienen el tono "zen" por defecto vuelven
-- a su color original. Los colores personalizados por el usuario no se tocan.
-- =============================================================================
UPDATE proceso p
   SET color = m.original
  FROM (VALUES
    ('#4f8a6e', '#16a34a'),  -- salvia     → verde
    ('#b8694a', '#ea580c'),  -- terracota  → naranja
    ('#9c7a2e', '#ca8a04'),  -- mostaza    → ámbar
    ('#a85f7f', '#db2777'),  -- rosa palo  → rosa
    ('#6f65a3', '#7c3aed'),  -- lavanda    → violeta
    ('#46709e', '#2563eb'),  -- azul acero → azul
    ('#2f7f88', '#0891b2'),  -- petróleo   → cian
    ('#a8524a', '#dc2626'),  -- ladrillo   → rojo
    ('#83588f', '#9333ea')   -- ciruela    → púrpura
  ) AS m (zen, original)
 WHERE lower(p.color) = m.zen;

ALTER TABLE proceso ALTER COLUMN color SET DEFAULT '#64748b';
