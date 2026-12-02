# Owner prototype media release gate

The owner-selected original demonstration is IMG_4992(1).mp4, approximately 39.6 MB.
The video was located in the project library, but its bytes were unavailable to
the build environment. Do not substitute manufacturer or third-party video.

## Import only verified source assets

1. Place the original owner video in the Basement Downloads folder. Preserve the
   original outside the repository. Check video and audio, and review for private
   family data, credentials and other material not approved for public release.
2. Encode a web MP4 with H.264/AAC, fast-start and the original aspect ratio. Keep
   each Cloudflare static asset comfortably below 25 MiB; do not discard the
   spoken interaction. Extract a clear still from the real device footage.
3. Add the resulting files under public/demo/freenove/. Change the project-only
   entry in src/data/original-media.ts to the real still, video path, owner
   credit and accurate description. Leave originalHardwareMedia unchanged.
4. If the enclosure becomes available, verify board revision and files, review
   redistribution terms and include print/assembly instructions. Put the
   enclosure behind the MAKHEX member-access design library rather than in
   public static assets. Set the enclosure URL only after verifying its route
   and anonymous-access rejection.
5. Run npm run check, npm run build, npm run qa, then test mobile and desktop
   video controls, audio, links, poster, project gallery and the BOM/cart.
   Obtain the separate production release authorization before publishing.

The existing manufacturer image remains a clearly labeled hardware reference
until the real media is available. Do not claim a playable demo or downloadable
enclosure before the assets and their routes are actually verified.
