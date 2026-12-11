Gebündelt aus npm (MIT-Lizenz):
- @elevenlabs/client 1.40.1 -> elevenlabs-client.min.js (esbuild, nur export Conversation, IIFE global ElevenLabsClient)
- @alexanderolsen/libsamplerate-js 2.1.2 -> libsamplerate.worklet.js (nur für Browser ohne sampleRate-Constraint)

Neu bauen: npm i @elevenlabs/client esbuild; echo "export { Conversation } from '@elevenlabs/client';" > entry.js;
npx esbuild entry.js --bundle --minify --format=iife --global-name=ElevenLabsClient --platform=browser --target=es2019 --legal-comments=eof --outfile=elevenlabs-client.min.js
