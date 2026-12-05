import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router'
import { it, expect } from 'vitest'
import Registro from '../../vistas/Registro'
import { server } from '../mocks/server'

it('valida la escala del promedio de pregrado al avanzar y al intentar enviar', async () => {
  server.use(
    http.get('http://localhost:8080/api/application/case/inscripciones/*', () =>
      HttpResponse.json([{ id: 1, nombre: 'Opción de prueba' }]),
    ),
  )
  render(<Registro />, { wrapper: MemoryRouter })

  for (const [label, option] of [
    ['Tipo de vinculación al programa', 'Opción de prueba'],
    [/Egresado de la UFPS/, 'Sí'],
    ['Programa al que se está inscribiendo', 'Opción de prueba'],
    ['Cohorte a la que se está inscribiendo', 'Opción de prueba'],
  ] as const) {
    const select = screen.getByLabelText(label)
    await waitFor(() => expect(select).toBeEnabled())
    fireEvent.click(select)
    fireEvent.mouseDown(screen.getByRole('option', { name: option }))
    await waitFor(() => expect(select).toHaveAttribute('aria-expanded', 'false'))
  }
  fireEvent.change(screen.getByLabelText('Título obtenido en pregrado'), { target: { value: 'Ingeniería' } })
  fireEvent.change(screen.getByLabelText('Títulos obtenidos en posgrado'), { target: { value: 'Ninguno' } })

  const labelPromedio = 'Promedio ponderado acumulado de pregrado'
  const mensajeRango = 'El promedio debe estar entre 0.0 y 5.0.'
  fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
  expect(screen.getAllByText('Ingresa el promedio ponderado acumulado.').length).toBeGreaterThan(0)

  for (const value of ['-0.1', '5.01', '45']) {
    fireEvent.change(screen.getByLabelText(labelPromedio), { target: { value } })
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getAllByText(mensajeRango).length).toBeGreaterThan(0)
  }

  fireEvent.click(screen.getByRole('button', { name: /Registro de usuario/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Enviar inscripción' }))
  expect(screen.getByLabelText(labelPromedio)).toBeInTheDocument()
  expect(screen.getAllByText(mensajeRango).length).toBeGreaterThan(0)

  for (const value of ['0.0', '4.5', '4.25', '5.0']) {
    fireEvent.change(screen.getByLabelText(labelPromedio), { target: { value } })
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByRole('heading', { name: 'Datos personales' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }))
  }
})
