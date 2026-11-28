-- =============================================================================
-- COC Panel · Migración 003 · Paleta "zen"
-- Fecha: 2026-11-28
-- Cambia a tonos apagados SOLO los procesos que aún tienen el color original
-- de la paleta anterior. Los colores personalizados por el usuario no se tocan.
-- =============================================================================
UPDATE proceso p
   SET color = m.nuevo
  FROM (VALUES
    ('#16a34a', '#4f8a6e'),  -- verde    → salvia
    ('#ea580c', '#b8694a'),  -- naranja  → terracota
    ('#ca8a04', '#9c7a2e'),  -- ámbar    → mostaza
    ('#db2777', '#a85f7f'),  -- rosa     → rosa palo
    ('#7c3aed', '#6f65a3'),  -- violeta  → lavanda
    ('#2563eb', '#46709e'),  -- azul     → azul acero
    ('#0891b2', '#2f7f88'),  -- cian     → petróleo
    ('#dc2626', '#a8524a'),  -- rojo     → ladrillo
    ('#9333ea', '#83588f')   -- púrpura  → ciruela
  ) AS m (viejo, nuevo)
 WHERE lower(p.color) = m.viejo;

ALTER TABLE proceso ALTER COLUMN color SET DEFAULT '#5a6572';
