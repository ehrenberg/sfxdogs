import { createServer as createHttpServer } from 'node:http'
import { createServer as createSmtpServer } from 'node:net'

const smtpPort = 1025
const httpPort = 8025
const messages = []

createSmtpServer((socket) => {
  let buffer = ''
  let inData = false
  let recipients = []
  socket.setEncoding('utf8')
  socket.write('220 mailsink\r\n')
  socket.on('error', () => {
    socket.destroy()
  })
  socket.on('data', (chunk) => {
    buffer += chunk
    for (;;) {
      if (inData) {
        const end = buffer.indexOf('\r\n.\r\n')
        if (end < 0) {
          return
        }
        messages.push({ to: recipients, text: buffer.slice(0, end) })
        buffer = buffer.slice(end + 5)
        inData = false
        recipients = []
        socket.write('250 ok\r\n')
        continue
      }
      const lineEnd = buffer.indexOf('\r\n')
      if (lineEnd < 0) {
        return
      }
      const line = buffer.slice(0, lineEnd)
      buffer = buffer.slice(lineEnd + 2)
      const command = line.toUpperCase()
      if (command.startsWith('RCPT TO:')) {
        recipients.push(line.slice(8).trim().replace(/^<|>$/g, '').toLowerCase())
        socket.write('250 ok\r\n')
      } else if (command === 'DATA') {
        inData = true
        socket.write('354 go\r\n')
      } else if (command === 'QUIT') {
        socket.end('221 bye\r\n')
        return
      } else {
        socket.write('250 ok\r\n')
      }
    }
  })
}).listen(smtpPort, '0.0.0.0')

createHttpServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://mailsink')
  const to = (url.searchParams.get('to') ?? '').toLowerCase()
  const found = messages.filter((message) => message.to.includes(to)).map((message) => message.text)
  response.writeHead(200, { 'Content-Type': 'application/json' })
  response.end(JSON.stringify({ messages: found }))
}).listen(httpPort, '0.0.0.0')
