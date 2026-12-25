import axios, { type AxiosRequestConfig } from 'axios'
import { httpConfig } from '../config/api'

const client = axios.create(httpConfig)

export function requestWithResponse<T>(config: AxiosRequestConfig) {
  return client.request<T>(config)
}

export async function request<T>(config: AxiosRequestConfig): Promise<T> {
  const { data } = await requestWithResponse<T>(config)
  return data
}
