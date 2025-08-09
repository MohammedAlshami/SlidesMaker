import { supabase } from './supabase';

export interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

/**
 * Upload a template image to Supabase storage
 */
export const uploadTemplateImage = async (
  file: File, 
  templateId: string, 
  slideId: string
): Promise<UploadResult> => {
  try {
    const fileName = `${templateId}/${slideId}_preview.png`;
    
    const { data, error } = await supabase.storage
      .from('template-previews')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: true
      });
    
    if (error) {
      console.error('Supabase upload error:', error);
      return { success: false, error: error.message };
    }
    
    const { data: { publicUrl } } = supabase.storage
      .from('template-previews')
      .getPublicUrl(fileName);
    
    return { success: true, url: publicUrl };
  } catch (error) {
    console.error('Upload error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
};

/**
 * Delete a template image from Supabase storage
 */
export const deleteTemplateImage = async (
  templateId: string, 
  slideId: string
): Promise<UploadResult> => {
  try {
    const fileName = `${templateId}/${slideId}_preview.png`;
    
    const { error } = await supabase.storage
      .from('template-previews')
      .remove([fileName]);
    
    if (error) {
      console.error('Supabase delete error:', error);
      return { success: false, error: error.message };
    }
    
    return { success: true };
  } catch (error) {
    console.error('Delete error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
};

/**
 * Get public URL for a template image
 */
export const getTemplateImageUrl = (
  templateId: string, 
  slideId: string
): string => {
  const fileName = `${templateId}/${slideId}_preview.png`;
  
  const { data: { publicUrl } } = supabase.storage
    .from('template-previews')
    .getPublicUrl(fileName);
  
  return publicUrl;
};

/**
 * List all images for a template
 */
export const listTemplateImages = async (
  templateId: string
): Promise<{ success: boolean; files?: string[]; error?: string }> => {
  try {
    const { data, error } = await supabase.storage
      .from('template-previews')
      .list(templateId);
    
    if (error) {
      console.error('Supabase list error:', error);
      return { success: false, error: error.message };
    }
    
    const files = data?.map(file => file.name) || [];
    return { success: true, files };
  } catch (error) {
    console.error('List error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}; 