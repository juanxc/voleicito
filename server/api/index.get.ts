const lugares = [
  {
    id: 1,
    nombre: 'Los Pinos',
    direccion: 'Av. Principal',
    horario: 'Martes/Jueves/Domingo 18:00 - 21:00',
    nivel: 'Nivel Barrio',
    foto: '/canchas/lospinos.jpg'
  },
  {
    id: 2,
    nombre: 'Cancha Municipal',
    direccion: 'Jr. Los Deportes',
    horario: 'Lunes/Miercoles/Viernes 19:00 - 22:00',
    nivel: 'Nivel Barrio',
    foto: '/canchas/lospinos.jpg'
  }
]

export default defineEventHandler(() => {
  return lugares
})
