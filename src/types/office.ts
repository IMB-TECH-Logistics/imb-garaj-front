export type Geometry = {
  type: "Point";
  coordinates: [number, number];
};

export type Polygon = {
  type: "Polygon";
  coordinates: number[][][];
};


export type Properties = {
  id: number
  address: string;
  region:number
  lunch_start_time: string;
  lunch_end_time: string;
  name: string;
  polygon: Polygon;
  users: string;
  locations: string[];
  employee_count?: number
  exists_count: number,
  total_count: number,
  absend_count: number
  persentage: number
  departments: number
}


export type Office = {
  type: "Feature";
  id: number;
  geometry: Geometry;
  properties: Properties;
};

export type FeatureCollection = {
  type: "FeatureCollection";
  features: Office[];
};









