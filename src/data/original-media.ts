// Exact-model source references; do not imply a shipped unit or our firmware.
export const originalHardwareMedia:Record<string,{credit:string;source:string;imageSource:string;caption:string}>={
  "freenove-fnk0104n": {
    "credit": "Freenove manufacturer listing, exact FNK0104N 3.5-inch variant",
    "source": "https://store.freenove.com/products/fnk0104?variant=46006024995014",
    "imageSource": "https://cdn.shopify.com/s/files/1/0612/4450/6310/files/FNK0104N.PT03_454d8fec-cf82-4eff-98a7-1f370f8575cc.jpg?v=1784173496",
    "caption": "Manufacturer image of the exact FNK0104N touchscreen; the displayed demo is not our AI firmware."
  },
  "waveshare-esp32-s3-amoled-206": {
    "credit": "Waveshare manufacturer product photography",
    "source": "https://www.waveshare.com/product/esp32-s3-touch-amoled-2.06.htm",
    "imageSource": "https://www.waveshare.com/media/catalog/product/cache/1/image/800x800/9df78eab33525d08d6e5fb8d27136e95/e/s/esp32-s3-touch-amoled-2.06-1.jpg",
    "caption": "Manufacturer photo of the exact S3 watch platform; factory UI shown, not MAKHEX firmware."
  },
  "lenovo-thinksmart-view-kit": {
    "credit": "m0s4ik/thinksmart-view-debian; upstream hardware reference",
    "source": "https://github.com/m0s4ik/thinksmart-view-debian/tree/02821bc601a0e0dde477777e5d86d7161da44a5a",
    "imageSource": "https://raw.githubusercontent.com/m0s4ik/thinksmart-view-debian/02821bc601a0e0dde477777e5d86d7161da44a5a/docs/images/thinksmart-view.png",
    "caption": "Upstream ThinkSmart View hardware running Debian; not our Zuzu device or an individual sale unit."
  }
};
export const originalProjectMedia:Record<string,{image:string;caption:string;credit:string;source:string;video?:string;enclosure?:{url:string;label:string;license:string}}>={
  "zuzu-family-companion": {
    "image": "/demo/zuzu/learning.png",
    "caption": "Actual Zuzu native UI preview with synthetic demo data, not a photographed device.",
    "credit": "MAKHEX Zuzu project",
    "source": "https://github.com/polygoku/makhex/tree/main/builds/zuzu-family-companion"
  },
  "freenove-ai-voice-companion": {
    "image": "/demo/freenove/freenove-poster.jpg",
    "video": "/demo/freenove/freenove-demo-short.mp4",
    "credit": "MAKHEX original owner-recorded demonstration",
    "source": "https://github.com/polygoku/makhex/tree/main/builds/freenove-ai-voice-companion",
    "caption": "Real assembled Freenove AI Voice Companion prototype. Watch the touchscreen feedback during an interactive voice session; this is owner footage, not a manufacturer demo. Extended waiting time has been shortened for presentation; actual response times vary.",
    "enclosure": {"url":"/members/freenove-designs/","label":"FREE V4.2 DESIGN FILES / SIGN IN","license":"Original MAKHEX owner-authorized download; separate redistribution or commercial manufacturing terms are not specified."}
  },
  "waveshare-ai-watch": {
    "image": "/product-media/waveshare-esp32-s3-amoled-206.jpg",
    "credit": "Waveshare manufacturer product photography",
    "source": "https://www.waveshare.com/product/esp32-s3-touch-amoled-2.06.htm",
    "caption": "Manufacturer photo of the exact S3 watch platform; factory UI shown, not MAKHEX firmware."
  }
};
