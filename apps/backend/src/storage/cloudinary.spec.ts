import { cloudinarySignature, publicIdOf } from './cloudinary.js';

describe('Cloudinary', () => {
  it('signe les paramètres comme la documentation de Cloudinary', () => {
    // Exemple officiel : https://cloudinary.com/documentation/authentication_signatures
    const signature = cloudinarySignature(
      { eager: 'w_400,h_300,c_pad|w_260,h_200,c_crop', public_id: 'sample_image', timestamp: 1315060510 },
      'abcd',
    );
    expect(signature).toBe('bfd09f95f331f558cbd1320e67aa8d488770583e');
  });

  it('trie les paramètres avant de signer', () => {
    expect(cloudinarySignature({ b: 2, a: 1 }, 's')).toBe(cloudinarySignature({ a: 1, b: 2 }, 's'));
  });

  it("retire l'extension pour obtenir l'identifiant public", () => {
    expect(publicIdOf('post/u1/abc.webp')).toBe('post/u1/abc');
    expect(publicIdOf('avatar/u1/abc')).toBe('avatar/u1/abc');
  });
});
