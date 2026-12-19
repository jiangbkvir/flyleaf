export default {
  meta: { title: 'QR Code Reader', description: 'Read and decode QR codes from images' },
  actions: { choose: 'Choose image', clear: 'Clear', copy: 'Copy decoded result', open: 'Open decoded link' },
  states: { success: 'QR code decoded', copied: 'Decoded result copied', choose: 'Choose or drop a QR code image', pending: 'QR code to decode', prompt: 'Click or drop a QR code image', local: 'The image is decoded locally and never uploaded', drop: 'Release to decode', loading: 'Reading QR code…', max: 'Maximum {count} MB', result: 'Decoded result', error: 'Could not decode the image. Try again.', imageLoad: 'Could not load the image. Choose another.', dimensions: 'Could not read image dimensions', unsupported: 'This browser cannot decode images', notFound: 'No QR code found. Choose a clearer image.', invalidType: 'Choose an image file', invalidFile: 'The image file is invalid', tooLarge: 'Image must be no larger than {count} MB' },
} as const
