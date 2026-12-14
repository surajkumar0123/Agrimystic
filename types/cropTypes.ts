// Farmer Crops Interfaces
export interface FarmerCropTypeName {
  id: number;
  name: string;
  farmer_crop_name_id: number;
  created_at: string;
  updated_at: string;
}

export interface FarmerCropNameAttributes {
  name: string;
  crop_image?: string;
  created_at: string;
  updated_at: string;
  farmer_crop_type_names: FarmerCropTypeName[];
}

export interface FarmerCropName {
  id: string;
  type: string;
  attributes: FarmerCropNameAttributes;
}

export interface FarmerCropAttributes {
  name: string;
  type: string;
  variety: string;
  description: string;
  moisture_content: string;
  quantity: string;
  price: string;
  contact_number: number;
  first_name: string;
  last_name: string;
  address: string;
  state: string;
  district: string;
  village: string;
  pincode: string;
  farmer_crop_images: string[];
  created_at: string;
  updated_at: string;
}

export interface FarmerCrop {
  id: string;
  type: string;
  attributes: FarmerCropAttributes;
}

export interface FarmerCropNamesResponse {
  farmer_crop_names: {
    data: FarmerCropName[];
  };
}

export interface PaginationMeta {
  current_page: number;
  next_page: number | null;
  prev_page: number | null;
  total_pages: number;
  total_count: number;
  per_page: number;
}

// Unified FarmerCropsResponse that handles both response formats
export interface FarmerCropsResponse {
  farmer_crops?: {
    data: FarmerCrop[];
  };
  data?: FarmerCrop[]; // For compatibility with owned endpoint
  meta?: PaginationMeta;
}

// Specific type for owned crops response
export interface OwnedFarmerCropsResponse {
  data: FarmerCrop[];
  meta?: PaginationMeta;
}

export interface CreateCropForm {
  farmer_crop_name_id: string;
  farmer_crop_type_name_id: string;
  variety: string;
  description: string;
  moisture_content: string;
  quantity: string;
  price: string;
  contact_number: string;
  farmer_crop_images: any[];
}

// Helper type guards for runtime type checking
export const isFarmerCropsResponse = (response: any): response is FarmerCropsResponse => {
  return response && (response.farmer_crops !== undefined || response.data !== undefined);
};

export const isOwnedFarmerCropsResponse = (response: any): response is OwnedFarmerCropsResponse => {
  return response && Array.isArray(response.data);
};

// Helper function to extract crops from any response format
export const extractCropsFromResponse = (response: FarmerCropsResponse | OwnedFarmerCropsResponse): FarmerCrop[] => {
  if ('farmer_crops' in response && response.farmer_crops) {
    return response.farmer_crops.data || [];
  }
  return response.data || [];
};

// Helper function to extract pagination meta
export const extractMetaFromResponse = (response: FarmerCropsResponse | OwnedFarmerCropsResponse): PaginationMeta => {
  return response.meta || {
    current_page: 1,
    total_pages: 1,
    total_count: 0,
    per_page: 10,
    next_page: null,
    prev_page: null
  };
};
// Add to your types file
export interface UpdateCropForm {
  farmer_crop_name_id?: string;
  farmer_crop_type_name_id?: string;
  variety?: string;
  description?: string;
  moisture_content?: string;
  quantity?: string;
  price?: string;
  contact_number?: string;
  farmer_crop_images?: any[];
}

