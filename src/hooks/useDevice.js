import { useContext } from 'react'
import { DeviceContext } from '../context/deviceContext'

export function useDevice() {
  const value = useContext(DeviceContext)
  if (!value) {
    throw new Error('useDevice must be used inside <DeviceProvider>')
  }
  return value
}