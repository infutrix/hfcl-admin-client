export const CABLE_TYPES_DATA = {
	types: [
		{
			type: "IBR",
			attributes: [
				{
					attribute_name: "Strand",
					attribute_color_count: 24,
					attribute_markings: false,
				},
				{
					attribute_name: "Ribbon",
					attribute_color_count: 0,
					attribute_markings: true,
				},
				{
					attribute_name: "Fiber",
					attribute_color_count: 12,
					attribute_markings: true,
				},
			],
		},
		{
			type: "Flat Ribbon",
			attributes: [
				{
					attribute_name: "Ribbon",
					attribute_color_count: 0,
					attribute_markings: true,
				},
				{
					attribute_name: "Fiber",
					attribute_color_count: 12,
					attribute_markings: false,
				},
			],
		},
		{
			type: "Multi Tube",
			attributes: [
				{
					attribute_name: "Tube",
					attribute_color_count: 0,
					attribute_markings: false,
				},
				{
					attribute_name: "Fiber",
					attribute_color_count: 12,
					attribute_markings: true,
				},
			],
		},
	],
} as const

export type CableTypesData = typeof CABLE_TYPES_DATA