import NextAuth from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import authOptions from '../../../../lib/auth'

const handler = NextAuth(authOptions as any)

export { handler as GET, handler as POST }
