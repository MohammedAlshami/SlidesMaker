import { supabase } from './supabase';

export interface UploadedFile {
  id: string;
  name: string;
  url: string;
  size: number;
  type: string;
  status: 'uploading' | 'uploaded' | 'error';
}

export const uploadFile = async (file: File): Promise<UploadedFile | null> => {
  try {
    // Generate a unique file name
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
    
    // Upload to Supabase storage
    const { data, error } = await supabase.storage
      .from('chat-files')
      .upload(fileName, file);

    if (error) {
      console.error('Error uploading file:', error);
      return null;
    }

    // Get the public URL
    const { data: urlData } = supabase.storage
      .from('chat-files')
      .getPublicUrl(fileName);

    return {
      id: data.path,
      name: file.name,
      url: urlData.publicUrl,
      size: file.size,
      type: file.type,
      status: 'uploaded'
    };
  } catch (error) {
    console.error('Error uploading file:', error);
    return null;
  }
};

export const deleteFile = async (filePath: string): Promise<boolean> => {
  try {
    const { error } = await supabase.storage
      .from('chat-files')
      .remove([filePath]);

    if (error) {
      console.error('Error deleting file:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error deleting file:', error);
    return false;
  }
}; 