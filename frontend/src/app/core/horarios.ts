import { Horario } from './models';

/** En plural, como se escribe en un aviso de horario: "Sábados de 8 am a 8 pm". */
const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábados', 'Domingos'];

/** "08:00:00" -> "8 am", "22:30:00" -> "10:30 pm", "23:59:59" -> "12 am" (medianoche). */
export function hora12(hora: string): string {
  let [h, m] = hora.split(':').map(Number);
  if (h === 23 && m === 59) {
    h = 0;
    m = 0;
  }
  const sufijo = h < 12 ? 'am' : 'pm';
  const h12 = h % 12 || 12;
  return m ? `${h12}:${String(m).padStart(2, '0')} ${sufijo}` : `${h12} ${sufijo}`;
}

/**
 * Resume el horario de la semana agrupando los días seguidos que atienden igual:
 *   ["Lunes a Viernes de 8 am a 10 pm", "Sábados de 8 am a 8 pm", "Domingos: cerrado"]
 * Abierto de 00:00 a 23:59 se muestra como "las 24 horas". Los días sin horario configurado no se muestran.
 */
export function resumenHorario(horarios: Horario[]): string[] {
  const porDia = new Map(horarios.map((h) => [h.dia_semana, h]));
  const descripcion = (h: Horario) => {
    if (!h.abierto) return ': cerrado';
    if (h.hora_apertura.startsWith('00:00') && h.hora_cierre.startsWith('23:59')) return 'las 24 horas';
    return `de ${hora12(h.hora_apertura)} a ${hora12(h.hora_cierre)}`;
  };

  const grupos: { desde: number; hasta: number; texto: string }[] = [];
  for (let dia = 0; dia < 7; dia++) {
    const horario = porDia.get(dia);
    if (!horario) continue;
    const texto = descripcion(horario);
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.hasta === dia - 1 && ultimo.texto === texto) {
      ultimo.hasta = dia;
    } else {
      grupos.push({ desde: dia, hasta: dia, texto });
    }
  }

  return grupos.map(({ desde, hasta, texto }) => {
    const dias = nombreDias(desde, hasta);
    return texto.startsWith(':') ? `${dias}${texto}` : `${dias} ${texto}`;
  });
}

/** (0, 4) -> "Lunes a Viernes", (5, 6) -> "Sábados y Domingos", (0, 6) -> "Todos los días" */
function nombreDias(desde: number, hasta: number): string {
  if (desde === 0 && hasta === 6) return 'Todos los días';
  if (desde === hasta) return DIAS[desde];
  return `${DIAS[desde]} ${hasta === desde + 1 ? 'y' : 'a'} ${DIAS[hasta]}`;
}
