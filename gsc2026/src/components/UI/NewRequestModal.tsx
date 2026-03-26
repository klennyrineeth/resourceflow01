import { useState } from 'react';
import { X, MapPin, Send, Mail } from 'lucide-react';
import Button from './Button';
import { db } from '../../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

interface NewRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function NewRequestModal({ isOpen, onClose }: NewRequestModalProps) {
  const [selectedType, setSelectedType] = useState('Medical');
  const [customType, setCustomType] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gettingLoc, setGettingLoc] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleGetLocation = () => {
    setGettingLoc(true);
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setGettingLoc(false);
          alert("📍 GPS Coordinates Captured! Your request will be pinpointed accurately on the tactical map.");
        },
        (err) => {
          console.error(err);
          setGettingLoc(false);
          alert("Unable to access GPS. Please enter your location manually.");
        }
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const name = formData.get('name') as string;
    const email = formData.get('email') as string;
    const location = formData.get('location') as string;
    const description = formData.get('description') as string;
    const phone = formData.get('phone') as string;
    const finalType = selectedType === 'Other' ? customType : selectedType;
    
    let finalLat = coords?.lat || null;
    let finalLng = coords?.lng || null;

    // Real-time Geocoding for typed addresses (Tactical Accuracy Upgrade)
    if (!finalLat && !finalLng && location) {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(location + ', India')}&limit=1`);
        const data = await response.json();
        if (data && data.length > 0) {
          finalLat = parseFloat(data[0].lat);
          finalLng = parseFloat(data[0].lon);
          console.log(`DEBUG: Geocoded ${location} to ${finalLat}, ${finalLng}`);
        }
      } catch (err) {
        console.warn("Geocoding failed, falling back to tactical mapping:", err);
      }
    }

    try {
      await addDoc(collection(db, 'requests'), {
        requesterName: name,
        requesterEmail: email,
        requesterPhone: phone,
        location: location,
        lat: finalLat,
        lng: finalLng,
        type: finalType,
        urgency: 'URGENT', 
        description: description,
        status: 'pending',
        createdAt: serverTimestamp()
      });
      
      onClose();
      setTimeout(() => {
        alert('Request Submitted Successfully! Signal established on tactical network.');
      }, 100);
    } catch (error) {
      console.error("Error adding document: ", error);
      alert('Failed to submit request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto">
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={onClose} />
        
        <div className="relative w-full max-w-lg transform overflow-hidden rounded-xl bg-white p-6 shadow-2xl transition-all">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-gray-900">Request New Assistance</h3>
            <button
              onClick={onClose}
              className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-500 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Requester Name</label>
              <input
                name="name"
                type="text"
                placeholder="Full Name"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-lg font-medium"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  name="email"
                  type="email"
                  placeholder="mail@example.com"
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-lg"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    name="location"
                    type="text"
                    placeholder="Street address or district"
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-lg"
                    required
                  />
                </div>
                <button
                  type="button"
                  onClick={handleGetLocation}
                  disabled={gettingLoc}
                  className={`px-3 rounded-lg border flex items-center justify-center transition-all ${
                    coords ? 'bg-green-50 border-green-200 text-green-600' : 'bg-gray-50 border-gray-200 text-gray-400 hover:bg-gray-100'
                  }`}
                  title="Use GPS for accurate mapping"
                >
                  {gettingLoc ? '...' : coords ? '✓' : <MapPin className="h-5 w-5" />}
                </button>
              </div>
              {coords && (
                 <p className="text-[10px] text-green-600 font-bold mt-1 uppercase tracking-widest">GPS Pinpoint Locked: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type of Help</label>
                <select 
                  name="type" 
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all bg-white text-lg"
                >
                  <option>Medical</option>
                  <option>Police</option>
                  <option>Food Supply</option>
                  <option>Rescue/Transport</option>
                  <option>Education</option>
                  <option>Logistics</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                <input
                  name="phone"
                  type="tel"
                  placeholder="+91..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all bg-white text-lg"
                  required
                />
              </div>
            </div>
            {selectedType === 'Other' && (
                <div className="animate-in fade-in slide-in-from-top-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Specify Type</label>
                  <input
                    type="text"
                    placeholder="Enter type of help..."
                    value={customType}
                    onChange={(e) => setCustomType(e.target.value)}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-lg font-medium"
                    required
                  />
                </div>
              )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Detailed Description</label>
              <textarea
                name="description"
                rows={4}
                placeholder="Describe current situation and specific requirements..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none text-lg"
                required
              ></textarea>
            </div>

            <div className="pt-4 flex gap-3">
              <Button 
                variant="secondary" 
                className="flex-1 h-11" 
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button 
                variant="primary" 
                className="flex-1 h-11" 
                type="submit"
                disabled={submitting}
              >
                {submitting ? 'Creating...' : <Send className="h-4 w-4 mr-2" />}
                Submit Request
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
