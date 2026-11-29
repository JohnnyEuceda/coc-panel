import { useEffect, useState } from 'react';
import { PALETA, PATRON_HEX } from './paleta';

interface Props {
  valor: string;
  onCambiar: (hex: string) => void;
}

/** Color por paleta, por código hexadecimal o con la rueda del sistema. */
export function SelectorColor({ valor, onCambiar }: Props) {
  const [texto, setTexto] = useState(valor);

  useEffect(() => setTexto(valor), [valor]);

  const escribir = (nuevo: string) => {
    const conAlmohadilla = nuevo.startsWith('#') ? nuevo : `#${nuevo}`;
    setTexto(conAlmohadilla);
    if (PATRON_HEX.test(conAlmohadilla)) onCambiar(conAlmohadilla.toLowerCase());
  };

  return (
    <div className="selector-color">
      <div className="selector-color__paleta" role="listbox" aria-label="Paleta de colores">
        {PALETA.map((c) => (
          <button
            key={c.hex}
            type="button"
            role="option"
            aria-selected={valor.toLowerCase() === c.hex}
            className={`muestra ${valor.toLowerCase() === c.hex ? 'muestra--activa' : ''}`}
            style={{ background: c.hex }}
            title={`${c.nombre} ${c.hex}`}
            onClick={() => onCambiar(c.hex)}
          />
        ))}
      </div>
      <div className="selector-color__manual">
        <label className="campo campo--en-linea">
          <span>Hex</span>
          <input
            type="text"
            value={texto}
            maxLength={7}
            onChange={(e) => escribir(e.target.value.trim())}
            className={PATRON_HEX.test(texto) ? '' : 'input--invalido'}
            aria-label="Color en hexadecimal"
          />
        </label>
        <label className="campo campo--en-linea" title="Abrir la rueda de colores">
          <span>Rueda</span>
          <input type="color" value={PATRON_HEX.test(valor) ? valor : '#000000'} onChange={(e) => onCambiar(e.target.value)} />
        </label>
        <span className="insignia" style={{ background: valor }}>
          Vista previa
        </span>
      </div>
    </div>
  );
}
