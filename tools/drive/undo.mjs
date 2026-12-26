// plain copy of a packed glb so that Blender can open it
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dequantize } from '@gltf-transform/functions'; import { MeshoptDecoder } from 'meshoptimizer'; import draco from 'draco3dgltf';
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'draco3d.decoder': await draco.createDecoderModule() });
for (const f of process.argv.slice(2)) { const d = await io.read(f); await d.transform(dequantize()); for (const e of d.getRoot().listExtensionsUsed()) if (/draco|meshopt|quant/i.test(e.extensionName)) e.dispose(); await io.write(f.replace('.glb', '_p.glb'), d); console.log(f); }
