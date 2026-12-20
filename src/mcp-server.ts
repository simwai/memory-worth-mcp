#!/usr/bin/env node
import { colorino } from 'colorino'
import { main } from './server.js'

main().catch((err) => {
  colorino.error('Server error:', err)
  process.exit(1)
})
