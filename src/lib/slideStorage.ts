// In-memory storage for slide content (for immediate access)
const slideStorage = new Map<string, string>();

// Store slide content
export const storeSlideContent = (slideId: string, htmlContent: string) => {
  slideStorage.set(slideId, htmlContent);
};

// Get slide content from memory
export const getSlideContent = (slideId: string): string | undefined => {
  return slideStorage.get(slideId);
};

// Clear slide content from memory
export const clearSlideContent = (slideId: string) => {
  slideStorage.delete(slideId);
};

// Clear all slide content from memory
export const clearAllSlideContent = () => {
  slideStorage.clear();
}; 