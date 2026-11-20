# Tenant identity-document files

| Metadata | Value |
| --- | --- |
| Type | note |
| Status | current |
| Owner | Binh Vo |
| Authority | Backend [Tenant contract](../../../BHMS_Backend/docs/integration/tenants/tenant-contract.md), Attachments |
| Last reviewed | 2026-11-21 |

The Tenant detail shows the front and back files of the identity document in `TenantAttachments`.
The server leaves `attachments` out without `tenant.sensitive.read`, so the panel does not render
then. Writing also needs `tenant.manage`, and staff cannot write on a shared profile.

## Upload

The file is the raw request body and the Tenant version a query parameter. Before sending, the
panel checks the name and size (5 MB, not empty, a known extension). The server judges the real
bytes, so these checks only save a pointless upload.

## HEIC and TIFF

A browser cannot draw HEIC/HEIF or TIFF, so the panel converts them to JPEG before upload
(`lib/convert-attachment.ts`). The converters load only when such a file is chosen. A TIFF keeps its
first page. An original may exceed 5 MB, because only the JPEG has to fit. The backend still accepts
HEIC and TIFF from other clients and stores them as they are; the panel offers those for download only.

| Library | Use | License | Notes |
| --- | --- | --- | --- |
| `heic-to` (`csp` build) | HEIC/HEIF to JPEG | LGPL-3.0 | libheif. No `eval` or WebAssembly, so `script-src 'self'` holds. About 3.2 MB (790 KB gzip), one lazy chunk |
| `utif2` | TIFF decode | MIT | About 100 KB |

LGPL-3.0 applies to `heic-to`: keep its license notice with the product and let the library be
replaced. It is loaded as its own chunk and is not modified.

## Preview and download

A preview is an `<img>` with a `data:` URL, because the page's CSP allows `data:` images and not
`blob:` ones. Previews are kept in memory for one minute after the panel closes. Downloads fetch the
file with the bearer token as a Blob and save it, as a plain link would carry no token. Formats a
browser cannot draw are offered for download only.
