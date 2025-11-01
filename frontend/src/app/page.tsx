'use client'

import {useEffect, useState} from 'react'
import { useRouter } from 'next/navigation'
import { isAuthenticated } from '@/utils/auth'

export default function Home() {
  const router = useRouter()
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setHydrated(true)
  }, [])


  useEffect(() => {
    if (!hydrated) return

    if (isAuthenticated()) {
      router.push('/chat')
    } else {
      router.push('/login')
    }
  }, [router])

  return null
}

