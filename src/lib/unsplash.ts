import { createApi } from 'unsplash-js';
import connectDB from './mongodb';
import Image from '@/models/Image';

// Using provided Unsplash access key
const UNSPLASH_ACCESS_KEY = 'GUYXs4YbS2yLSkRkQMtEpKLcWJfmfiEPBhfdxlkBVFM';

export const unsplash = createApi({
  accessKey: UNSPLASH_ACCESS_KEY,
});

export interface UnsplashImage {
  id: string;
  url: string;
  alt: string;
  width: number;
  height: number;
  color: string;
}

export const searchImages = async (query: string, count: number = 1): Promise<UnsplashImage[]> => {
  try {
    // First, check if we have cached images for this query
    await connectDB();
    const cachedImages = await Image.find({ query }).limit(count).sort({ createdAt: -1 });
    
    if (cachedImages.length >= count) {
      console.log(`📎 Found ${cachedImages.length} cached images for query: "${query}"`);
      return cachedImages.map(img => ({
        id: img.unsplashId,
        url: img.imageUrl,
        alt: img.alt,
        width: img.width,
        height: img.height,
        color: img.color,
      }));
    }

    // If not enough cached images, fetch from Unsplash
    console.log(`🔍 Fetching new images from Unsplash for query: "${query}"`);
    const result = await unsplash.search.getPhotos({
      query,
      page: 1,
      perPage: count,
      orientation: 'landscape',
    });

    if (result.errors) {
      console.error('Unsplash API error:', result.errors);
      return [];
    }

    const photos = result.response?.results || [];
    const unsplashImages: UnsplashImage[] = [];

    // Process and cache each image
    for (const photo of photos) {
      const imageData = {
        id: photo.id,
        url: photo.urls.regular,
        alt: photo.alt_description || query,
        width: photo.width,
        height: photo.height,
        color: photo.color || '#f3f4f6',
      };

      // Cache the image in database
      try {
        const existingImage = await Image.findOne({ unsplashId: photo.id });
        if (!existingImage) {
          await Image.create({
            title: query,
            imageUrl: photo.urls.regular,
            query: query,
            alt: photo.alt_description || query,
            width: photo.width,
            height: photo.height,
            color: photo.color || '#f3f4f6',
            unsplashId: photo.id,
          });
          console.log(`💾 Cached new image: ${photo.id} for query: "${query}"`);
        }
      } catch (cacheError) {
        console.error('Error caching image:', cacheError);
        // Continue even if caching fails
      }

      unsplashImages.push(imageData);
    }

    return unsplashImages;
  } catch (error) {
    console.error('Error fetching images:', error);
    return [];
  }
};

export const getRandomImage = async (category: string = 'technology'): Promise<UnsplashImage | null> => {
  try {
    const result = await unsplash.photos.getRandom({
      query: category,
      orientation: 'landscape',
    });

    if (result.errors) {
      console.error('Unsplash API error:', result.errors);
      return null;
    }

    const photo = Array.isArray(result.response) ? result.response[0] : result.response;
    
    if (!photo) return null;

    return {
      id: photo.id,
      url: photo.urls.regular,
      alt: photo.alt_description || category,
      width: photo.width,
      height: photo.height,
      color: photo.color || '#f3f4f6',
    };
  } catch (error) {
    console.error('Error fetching random image from Unsplash:', error);
    return null;
  }
};