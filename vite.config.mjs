import {interviewMail} from './integration/interview-mail.mjs';
import {localParser} from './integration/local-parser.mjs';
import {defineConfig} from 'vite';
import {resolve} from 'node:path';
const root = resolve('lab/v2');
export default defineConfig({
  root,
  plugins: [{name:'interview-mail',configureServer:interviewMail,configurePreviewServer:interviewMail},{name:'local-parser',configureServer:localParser,configurePreviewServer:localParser}],
  server: {
    port: 5176,
    strictPort: true,
    fs: {allow: [process.cwd()]},
    proxy: { '/api': {target: 'http://localhost:3000',changeOrigin:true,headers:{origin:process.env.PUBLIC_URL || 'http://localhost:5173'}} },
  },
  build: {
    outDir: resolve('dist'),
    emptyOutDir: true,
    rolldownOptions: {
      input: ['index.html', 'flows.html', 'requests/index.html'].map(file=>resolve(root,file)),
    },
  },
});
