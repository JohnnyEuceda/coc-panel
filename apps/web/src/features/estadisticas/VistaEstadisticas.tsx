import { useEffect } from 'react';
import { usePersistente } from '../../shared/hooks/usePersistente';
import { useCarga } from '../../shared/hooks/useCarga';
import { formatearMinutos } from '../../shared/lib/formato';
import {
  IconoActividad,
  IconoCalendario,
  IconoDetenido,
  IconoMonitoreadoPor,
  IconoReloj,
  IconoTop,
  TAM_ICONO,
} from '../../shared/ui/iconos';
import { useSesion } from '../acceso/sesion';
import { apiEstadisticas, PERIODOS, type ElementoTop, type Periodo } from './api';
import { GraficoBarras } from './GraficoBarras';

const REFRESCO_MS = 60_000;

/**
 * Estadísticas históricas. Lo "en vivo" (en ruta, detenidos) ya está en
 * Monitoreo; aquí van conteos del periodo y rankings de viajes FINALIZADOS
 * para encontrar patrones: quién se detiene más, rutas más largas, horas pico.
 * "Monitoreado por mí" limita todo a los viajes que tuve en mi pantalla.
 */
export function VistaEstadisticas() {
  const { usuario } = useSesion();
  const [periodo, setPeriodo] = usePersistente<Periodo>('coc.estadisticas.periodo', 'mes');
  const [mio, setMio] = usePersistente('coc.estadisticas.mio', false);
  const { datos, error, recargar } = useCarga(() => apiEstadisticas.obtener(periodo, mio), `${periodo}-${mio}`);

  useEffect(() => {
    const intervalo = window.setInterval(() => void recargar(), REFRESCO_MS);
    return () => window.clearInterval(intervalo);
  }, [recargar]);

  const etiquetaPeriodo = (PERIODOS.find((p) => p.id === periodo)?.etiqueta ?? '').toLowerCase();
  const c = datos?.conteos;
  const r = datos?.resumen;
  const pctDetencion = r && r.finalizados > 0 ? Math.round((r.conDetencion / r.finalizados) * 100) : 0;

  return (
    <>
      <div className="tarjeta__titulo estadisticas__barra">
        <div className="segmentado" role="group" aria-label="Periodo">
          {PERIODOS.map((p) => (
            <button key={p.id} aria-pressed={periodo === p.id} onClick={() => setPeriodo(p.id)}>
              {p.etiqueta}
            </button>
          ))}
        </div>
        <button
          className={`boton ${mio ? '' : 'boton--fantasma'}`}
          aria-pressed={mio}
          onClick={() => setMio(!mio)}
          title="Solo los viajes que tuviste en tu pantalla de Monitoreo mientras estaban en ruta"
        >
          <IconoMonitoreadoPor size={TAM_ICONO} /> Monitoreado por mí
        </button>
      </div>
      <p className="nota">
        {mio ? `Viajes monitoreados por ${usuario.nombreCompleto}. ` : ''}
        Viajes contados por hora de salida, sin cancelados. Los rankings usan viajes finalizados.
      </p>

      {error && <p className="error">{error}</p>}

      {c && r && (
        <div className="kpis">
          <article className="kpi">
            <span className="kpi__cabecera">
              <IconoActividad size={TAM_ICONO} /> Viajes · {etiquetaPeriodo}
            </span>
            <span className="kpi__valor">{c[periodo]}</span>
            <span className="kpi__nota">{r.finalizados} finalizados</span>
          </article>
          <article className="kpi">
            <span className="kpi__cabecera">
              <IconoCalendario size={TAM_ICONO} /> Viajes · este año
            </span>
            <span className="kpi__valor">{c.anio}</span>
            <span className="kpi__nota">
              Hoy {c.hoy} · Semana {c.semana} · Mes {c.mes}
            </span>
          </article>
          <article className="kpi">
            <span className="kpi__cabecera">
              <IconoReloj size={TAM_ICONO} /> Duración promedio
            </span>
            <span className="kpi__valor">{r.duracionPromedioMin === null ? '—' : formatearMinutos(r.duracionPromedioMin)}</span>
            <span className="kpi__nota">De salida a llegada</span>
          </article>
          <article className="kpi">
            <span className="kpi__cabecera">
              <IconoDetenido size={TAM_ICONO} /> Viajes con detención
            </span>
            <span className="kpi__valor">{pctDetencion}%</span>
            <span className="kpi__nota">
              {r.detenciones} detenciones · {formatearMinutos(r.minutosDetenido)} detenidos
            </span>
          </article>
        </div>
      )}

      {datos && (
        <div className="estadisticas__rejilla">
          <section className="tarjeta">
            <div className="tarjeta__titulo">
              <h2>Viajes por proceso · {etiquetaPeriodo}</h2>
            </div>
            <GraficoBarras
              unidad="viajes"
              datos={datos.porProceso.map((p) => ({ id: p.id, etiqueta: p.nombre, color: p.color, valor: p.valor }))}
            />
          </section>

          <section className="tarjeta">
            <div className="tarjeta__titulo">
              <h2>Salidas por hora del día</h2>
            </div>
            <Horas valores={datos.porHora} />
          </section>

          <Top
            titulo="Motoristas con más viajes"
            elementos={datos.tops.motoristasViajes}
            unidad="viajes"
            extra={(e) => (e.extra === null ? '' : `prom. ${formatearMinutos(e.extra)}`)}
          />
          <Top
            titulo="Motoristas con más detenciones"
            elementos={datos.tops.motoristasDetenciones}
            unidad="detenciones"
            extra={(e) => `${formatearMinutos(e.extra ?? 0)} detenido`}
          />
          <Top
            titulo="Unidades con más detenciones"
            elementos={datos.tops.unidadesDetenciones}
            unidad="detenciones"
            extra={(e) => `${formatearMinutos(e.extra ?? 0)} detenida`}
          />
          <Top
            titulo="Empresas con más tiempo detenido"
            elementos={datos.tops.empresasDetenido}
            unidad="min"
            formatoValor={(v) => formatearMinutos(v)}
            extra={(e) => `${e.extra ?? 0} detenciones`}
          />
          <Top
            titulo="Rutas más frecuentes"
            elementos={datos.tops.rutas}
            unidad="viajes"
            extra={(e) => (e.extra === null ? '' : `prom. ${formatearMinutos(e.extra)}`)}
            ancho
          />
        </div>
      )}
    </>
  );
}

/** Ranking: posición, nombre, barra proporcional (un solo tono) y dato secundario. */
function Top(props: {
  titulo: string;
  elementos: ElementoTop[];
  unidad: string;
  extra: (e: ElementoTop) => string;
  formatoValor?: (v: number) => string;
  ancho?: boolean;
}) {
  const maximo = Math.max(1, ...props.elementos.map((e) => e.valor));
  return (
    <section className={`tarjeta ${props.ancho ? 'estadisticas__ancho' : ''}`}>
      <div className="tarjeta__titulo">
        <h2 className="con-icono">
          <IconoTop size={TAM_ICONO} /> {props.titulo}
        </h2>
      </div>
      {props.elementos.length === 0 ? (
        <p className="vacio">Sin datos en este periodo.</p>
      ) : (
        <ol className="top">
          {props.elementos.map((e, i) => (
            <li key={`${e.id}-${i}`} className="top__fila" aria-label={`${i + 1}. ${e.nombre}: ${e.valor} ${props.unidad}`}>
              <span className="top__posicion">{i + 1}</span>
              <span className="top__nombre" title={e.nombre}>
                {e.nombre}
                <span className="sub-linea">{props.extra(e)}</span>
              </span>
              <span className="top__pista">
                <span className="top__barra" style={{ width: `${(e.valor / maximo) * 100}%` }} />
              </span>
              <span className="top__valor mono">{props.formatoValor ? props.formatoValor(e.valor) : e.valor}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** 24 columnas (una por hora). Resalta la hora pico. */
function Horas({ valores }: { valores: number[] }) {
  const maximo = Math.max(1, ...valores);
  const total = valores.reduce((s, v) => s + v, 0);
  const pico = valores.indexOf(Math.max(...valores));
  if (total === 0) return <p className="vacio">Sin salidas en este periodo.</p>;
  return (
    <>
      <div className="horas" role="list">
        {valores.map((v, h) => (
          <div key={h} className="horas__columna" role="listitem" title={`${String(h).padStart(2, '0')}:00 — ${v} salidas`}>
            <span className={`horas__barra ${h === pico ? 'horas__barra--pico' : ''}`} style={{ height: `${(v / maximo) * 100}%` }} />
            <span className="horas__etiqueta">{h % 3 === 0 ? String(h).padStart(2, '0') : ''}</span>
          </div>
        ))}
      </div>
      <p className="nota">
        Hora pico: <strong>{String(pico).padStart(2, '0')}:00</strong> ({valores[pico]} salidas)
      </p>
    </>
  );
}
