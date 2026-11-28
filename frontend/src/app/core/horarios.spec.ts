import { hora12, resumenHorario } from './horarios';
import { Horario } from './models';

function horario(dia_semana: number, hora_apertura: string, hora_cierre: string, abierto = true): Horario {
  return { id: dia_semana + 1, dia_semana, dia: '', hora_apertura, hora_cierre, abierto };
}

describe('hora12', () => {
  it('convierte a formato de 12 horas', () => {
    expect(hora12('08:00:00')).toBe('8 am');
    expect(hora12('12:00:00')).toBe('12 pm');
    expect(hora12('22:30:00')).toBe('10:30 pm');
    expect(hora12('00:00:00')).toBe('12 am');
    expect(hora12('23:59:59')).toBe('12 am'); // "hasta medianoche"
  });
});

describe('resumenHorario', () => {
  it('agrupa los días seguidos con el mismo horario', () => {
    const semana = [
      ...[0, 1, 2, 3, 4].map((d) => horario(d, '08:00:00', '22:00:00')),
      horario(5, '08:00:00', '20:00:00'),
      horario(6, '08:00:00', '14:00:00'),
    ];
    expect(resumenHorario(semana)).toEqual([
      'Lunes a Viernes de 8 am a 10 pm',
      'Sábados de 8 am a 8 pm',
      'Domingos de 8 am a 2 pm',
    ]);
  });

  it('muestra los días cerrados y une dos días seguidos con "y"', () => {
    const semana = [
      ...[0, 1, 2, 3, 4].map((d) => horario(d, '06:00:00', '22:00:00')),
      horario(5, '08:00:00', '12:00:00', false),
      horario(6, '08:00:00', '12:00:00', false),
    ];
    expect(resumenHorario(semana)).toEqual(['Lunes a Viernes de 6 am a 10 pm', 'Sábados y Domingos: cerrado']);
  });

  it('todos los días iguales y días sin configurar', () => {
    expect(resumenHorario([0, 1, 2, 3, 4, 5, 6].map((d) => horario(d, '00:00:00', '23:59:59')))).toEqual([
      'Todos los días las 24 horas',
    ]);
    expect(resumenHorario([horario(0, '07:00:00', '19:00:00'), horario(2, '07:00:00', '19:00:00')])).toEqual([
      'Lunes de 7 am a 7 pm',
      'Miércoles de 7 am a 7 pm',
    ]);
    expect(resumenHorario([])).toEqual([]);
  });
});
