import { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

const API_BASE = "http://127.0.0.1:8080";

function App() {
  const [destination, setDestination] = useState("");
  const [days, setDays] = useState("");
  const [interests, setInterests] = useState("");
  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeDay, setActiveDay] = useState(0);

  // Fetch saved trips on component mount
  useEffect(() => {
    fetchTrips();
  }, []);

  async function fetchTrips() {
    try {
      const res = await axios.get(`${API_BASE}/trips`);
      setTrips(res.data);
      // If we don't have a selected trip and there are trips, show the latest one
      if (res.data.length > 0 && !selectedTrip) {
        setSelectedTrip(res.data[0]);
        setActiveDay(0);
      }
    } catch (err) {
      console.error("Error fetching trips:", err);
    }
  }

  async function generatePlan(e) {
    e.preventDefault();
    if (!destination.trim() || !days || !interests.trim()) {
      setError("Please fill out all fields.");
      return;
    }
    
    setLoading(true);
    setError(null);
    setSelectedTrip(null);

    try {
      const res = await axios.post(`${API_BASE}/plan`, {
        destination,
        days: Number(days),
        interests
      });
      // The API returns the saved trip including ID
      setSelectedTrip(res.data);
      setActiveDay(0);
      
      // Clear inputs
      setDestination("");
      setDays("");
      setInterests("");
      
      // Refresh sidebar list
      await fetchTrips();
    } catch (err) {
      console.error(err);
      const errMsg = err.response?.data?.detail || err.message || "An error occurred";
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id, e) {
    e.stopPropagation(); // Prevent selecting the trip when clicking delete
    if (!window.confirm("Are you sure you want to delete this trip?")) {
      return;
    }

    try {
      await axios.delete(`${API_BASE}/trips/${id}`);
      if (selectedTrip && selectedTrip.id === id) {
        setSelectedTrip(null);
      }
      fetchTrips();
    } catch (err) {
      console.error("Error deleting trip:", err);
      setError("Failed to delete trip.");
    }
  }

  const filteredTrips = trips.filter(trip =>
    trip.destination.toLowerCase().includes(searchTerm.toLowerCase()) ||
    trip.interests.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Safely extract day-by-day plan list
  const getDaysList = () => {
    if (!selectedTrip || !selectedTrip.plan) return [];
    const itinerary = selectedTrip.plan;
    return Array.isArray(itinerary) ? itinerary : (itinerary.plan || itinerary.itinerary || []);
  };

  const daysList = getDaysList();
  const activeDayPlan = daysList[activeDay];

  return (
    <div className="app-container">
      {/* Sidebar for History */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>🎒 TripVerse</h2>
          <p className="sidebar-subtitle">Your AI Travel Journal</p>
        </div>
        
        <div className="search-bar">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
          <input
            type="text"
            placeholder="Search past trips..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="saved-trips-list">
          {filteredTrips.length === 0 ? (
            <p className="empty-message">No trips found</p>
          ) : (
            filteredTrips.map((trip) => (
              <div
                key={trip.id}
                className={`trip-item-card ${selectedTrip && selectedTrip.id === trip.id ? "active" : ""}`}
                onClick={() => {
                  setSelectedTrip(trip);
                  setActiveDay(0);
                }}
              >
                <div className="trip-item-info">
                  <span className="trip-item-dest">✈️ {trip.destination}</span>
                  <span className="trip-item-days">{trip.days} Days • {trip.interests.slice(0, 20)}{trip.interests.length > 20 ? "..." : ""}</span>
                </div>
                <button
                  className="delete-btn"
                  onClick={(e) => handleDelete(trip.id, e)}
                  title="Delete Itinerary"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="main-content">
        {/* Form area */}
        <section className="form-card-container">
          <div className="glass-card plan-form-card">
            <h1 className="main-title">Create a New Journey</h1>
            <p className="main-desc">Let AI curate your perfect travel schedule in seconds.</p>
            
            <form onSubmit={generatePlan} className="plan-form">
              <div className="input-group">
                <label>Where to?</label>
                <div className="input-wrapper">
                  <span className="input-icon">📍</span>
                  <input
                    type="text"
                    placeholder="e.g. Kyoto, Japan"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="input-group-row">
                <div className="input-group flex-1">
                  <label>Duration (Days)</label>
                  <div className="input-wrapper">
                    <span className="input-icon">📅</span>
                    <input
                      type="number"
                      min="1"
                      max="30"
                      placeholder="e.g. 5"
                      value={days}
                      onChange={(e) => setDays(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="input-group flex-2">
                  <label>Interests / Travel Style</label>
                  <div className="input-wrapper">
                    <span className="input-icon">✨</span>
                    <input
                      type="text"
                      placeholder="e.g. Food, temples, nature, photography"
                      value={interests}
                      onChange={(e) => setInterests(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <button type="submit" className="submit-btn" disabled={loading}>
                {loading ? (
                  <span className="loading-spinner-wrapper">
                    <span className="spinner"></span> Mapping adventure...
                  </span>
                ) : (
                  <>🪄 Generate Itinerary</>
                )}
              </button>
            </form>

            {error && (
              <div className="error-alert">
                <span>⚠️ {error}</span>
              </div>
            )}
          </div>
        </section>

        {/* Display Active Itinerary */}
        <section className="itinerary-display-area">
          {loading ? (
            <div className="loading-card glass-card">
              <div className="compass-animation">🧭</div>
              <h3>Assembling your customized plan...</h3>
              <p>Consulting Gemini AI to find the best spots, routes, and experiences based on your interests.</p>
            </div>
          ) : selectedTrip ? (
            <div className="glass-card itinerary-card animate-fade-in">
              <div className="itinerary-header">
                <div className="header-badge">🚀 Active Itinerary</div>
                <h2>Explore {selectedTrip.destination}</h2>
                <div className="itinerary-meta">
                  <span>⏱️ <strong>{selectedTrip.days}</strong> Days</span>
                  <span>🎨 Interests: <strong>{selectedTrip.interests}</strong></span>
                </div>
              </div>

              {daysList.length > 0 ? (
                <div className="itinerary-body">
                  {/* Day tabs */}
                  <div className="day-tabs">
                    {daysList.map((d, index) => (
                      <button
                        key={index}
                        className={`day-tab-btn ${activeDay === index ? "active" : ""}`}
                        onClick={() => setActiveDay(index)}
                      >
                        Day {d.day || index + 1}
                      </button>
                    ))}
                  </div>

                  {/* Selected Day Content */}
                  {activeDayPlan && (
                    <div className="day-plan-details animate-slide-up">
                      <div className="day-plan-title-bar">
                        <h3>Day {activeDayPlan.day || activeDay + 1}: {activeDayPlan.city || selectedTrip.destination}</h3>
                      </div>
                      
                      <div className="activities-timeline">
                        {Array.isArray(activeDayPlan.activities) && activeDayPlan.activities.length > 0 ? (
                          activeDayPlan.activities.map((activity, aIndex) => {
                            const actText = typeof activity === "string" ? activity : JSON.stringify(activity);
                            return (
                              <div key={aIndex} className="activity-card-wrapper">
                                <div className="timeline-node">
                                  <div className="node-dot"></div>
                                  {aIndex < activeDayPlan.activities.length - 1 && <div className="node-line"></div>}
                                </div>
                                <div className="activity-card">
                                  <span className="activity-number">Activity {aIndex + 1}</span>
                                  <p>{actText}</p>
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <p className="no-activities">Relax and explore the city at your own leisure today!</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="malformed-warning">
                  <p>⚠️ The generated plan could not be displayed day-by-day. Showing raw details:</p>
                  <pre>{JSON.stringify(selectedTrip.plan, null, 2)}</pre>
                </div>
              )}
            </div>
          ) : (
            <div className="welcome-card glass-card">
              <div className="welcome-icon">🌍</div>
              <h2>Where will you go next?</h2>
              <p>Enter a destination above or select a past trip from your sidebar history to view and manage your travel itineraries.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;