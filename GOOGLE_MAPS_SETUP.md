# Google Maps API Setup Guide

## Step 1: Get Google Maps API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the following APIs:
   - Maps JavaScript API
   - Places API
   - Geocoding API
   - Directions API

4. Go to "Credentials" and create an API key
5. Restrict the API key (recommended):
   - Set application restrictions to "HTTP referrers"
   - Add your domains: `localhost:3000`, `localhost:3001`, your production domain
   - Set API restrictions to the enabled APIs above

## Step 2: Add API Key to Your Project

1. Open the `.env` file in the frontend directory
2. Replace `your_google_maps_api_key_here` with your actual API key:

```
REACT_APP_GOOGLE_MAPS_API_KEY=AIzaSyC_YOUR_ACTUAL_API_KEY_HERE
```

3. Restart your React development server:
```bash
cd frontend
npm start
```

## Step 3: Verify Setup

1. Go to the "Add Parking Spot" form as an owner
2. You should see the Google Maps interface in the location picker
3. Search for locations and click on the map to set coordinates
4. Go to the search page and test the map view with parking spots

## Features Implemented

✅ **Owner Location Picker**
- Interactive Google Maps for setting parking spot locations
- Search box for finding locations
- Click-to-place markers
- Address auto-completion

✅ **User Map View**
- See all parking spots on Google Maps
- Interactive markers with spot details
- Info windows with booking options
- Distance calculation from user location

✅ **Navigation Integration**
- Navigate buttons that open Google Maps app
- Direct GPS navigation to parking spots
- Works on both mobile and desktop

✅ **Location-based Search**
- Find parking spots near your current location
- Distance-based filtering and sorting
- Proximity search with radius

## Pricing Information

Google Maps API has a free tier:
- $200 monthly credit (covers ~28,000 map loads)
- Pay-as-you-use beyond free tier
- Most small to medium apps stay within free limits

## Troubleshooting

**"Failed to load Google Maps"**
- Check if API key is correctly set in .env file
- Verify the APIs are enabled in Google Cloud Console
- Check browser console for specific error messages

**Maps not showing**
- Ensure your domain is whitelisted in API key restrictions
- Check if billing is enabled on your Google Cloud account
- Try removing API key restrictions temporarily for testing

**Search not working**
- Ensure Places API is enabled
- Check API key has Places API access
- Verify network connectivity

## Next Steps

After setup, you can:
1. Test the location picker when creating parking spots
2. Use the map view to search for parking spots
3. Use navigation features to get directions
4. Implement more advanced features like:
   - Real-time traffic information
   - Public transit integration
   - Street view integration
   - Custom map styling