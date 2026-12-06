import { Helmet } from 'react-helmet-async'

export default function Seo({ title, description, noindex = false }) {
  const pageTitle = title ? `${title} | Sample Developer` : 'Sample Developer Portfolio'
  const pageDescription = description || 'Sample Developer personal portfolio'
  return (
    <Helmet>
      <title>{pageTitle}</title>
      <meta name="description" content={pageDescription} />
      {noindex ? <meta name="robots" content="noindex,nofollow" /> : null}
      <link rel="canonical" href={typeof window === 'undefined' ? '/' : window.location.href} />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={pageDescription} />
      <meta property="og:type" content="website" />
      <meta property="og:image" content="/icons/icon-512.png" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={pageDescription} />
    </Helmet>
  )
}
