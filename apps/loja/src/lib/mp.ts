import 'server-only';
import { mp } from '@eder/db';
export type Pix = import('@eder/db').mp.Pix;
export const { criarPix, consultar, assinaturaValida, pixLigado } = mp;
