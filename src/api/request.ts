import axios, { type AxiosRequestConfig } from 'axios'
import { httpConfig } from '../config/api'

const client = axios.create(httpConfig)

export async function request<T>(config: AxiosRequestConfig): Promise<T> {
  const { data } = await client.request<T>(config)
  return data
}
