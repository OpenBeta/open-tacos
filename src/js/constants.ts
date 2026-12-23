export const ClimbTypeToColor = {
  sport: 'indigo-400',
  trad: 'red-700',
  boulder: 'green-700',
  tr: 'yellow-400'
}

// Complains about SSR render, need to check for window object
export const Auth0Config = {
  domain: 'dev-fmjy7n5n.us.auth0.com',
  clientId: '0Eth3vOcH6IY75szP00kVQmQt8KhzZmL',
  redirectUri: typeof window !== 'undefined' ? window.location.origin + '/edit' : 'ran in node.js',
  audience: 'https://git-gateway',
  scope: 'profile openid read:current_user'
}

export const DISCORD_INVITE_URL = process.env.NEXT_PUBLIC_DISCORD_INVITE ?? 'https://discord.gg/a6vuuTQxS8'
