import React, { useState, useEffect } from 'react';
import { X, Plane, User, ShoppingBag, DollarSign, Plus, Trash2 } from 'lucide-react';
import { formatHmTimeInput } from '../utils/formatTimeInput.js';
import SuggestInput from './SuggestInput.jsx';
const EMPTY_ERRORS = { passenger: {}, route: {}, segments: [], bags: {}, pricing: {} };

function FieldError({ message }) {
  if (!message) return null;
  return <p className="text-[11px] text-rose-600 mt-1 font-medium">{message}</p>;
}

function fieldBorder(hasError) {
  return hasError ? 'border-rose-500 ring-1 ring-rose-200 bg-rose-50/20' : 'border-slate-200';
}

function createEmptyFlightSegment() {
  return {
    routeFrom: '',
    routeTo: '',
    flightDate: '',
    departureTime: '',
    arrivalDate: '',
    arrivalTime: '',
    airline: '',
    flightNumber: '',
    cabinClass: '',
    aircraft: '',
    flightDuration: '',
  };
}

function deriveTripFromSegments(segments) {
  if (!segments.length) return { stops: 0, connectingAirports: [] };
  const stops = Math.max(0, segments.length - 1);
  const connectingAirports = [];
  for (let i = 0; i < segments.length - 1; i++) {
    const hub = segments[i].routeTo?.trim();
    if (hub) connectingAirports.push(hub);
  }
  return { stops, connectingAirports };
}

export default function CreateBookingModal({
  isOpen,
  onClose,
  onSave,
  formMode,
  editingBooking,
  fieldSuggestions = {},
}) {
  const suggest = formMode === 'create' ? fieldSuggestions : {};
  const [activeTab, setActiveTab] = useState('passenger');

  const [passportNumber, setPassportNumber] = useState('');
  const [surname, setSurname] = useState('');
  const [givenName, setGivenName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [emailAddress, setEmailAddress] = useState('');

  const [fromAirport, setFromAirport] = useState('');
  const [fromCode, setFromCode] = useState('');
  const [fromCountry, setFromCountry] = useState('');
  const [toAirport, setToAirport] = useState('');
  const [toCode, setToCode] = useState('');
  const [toCountry, setToCountry] = useState('');

  const [departureAirport, setDepartureAirport] = useState('');
  const [arrivalAirport, setArrivalAirport] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [arrivalDate, setArrivalDate] = useState('');
  const [departureTime, setDepartureTime] = useState('');
  const [arrivalTime, setArrivalTime] = useState('');
  const [departureDay, setDepartureDay] = useState('');
  const [arrivalDay, setArrivalDay] = useState('');
  const [stops, setStops] = useState('');
  const [connectingAirports, setConnectingAirports] = useState([]);

  const [allowedBags, setAllowedBags] = useState('');
  const [bagDetails, setBagDetails] = useState([]);

  const [flightSegments, setFlightSegments] = useState([createEmptyFlightSegment()]);
  const [layoverAirport, setLayoverAirport] = useState('');
  const [layoverTime, setLayoverTime] = useState('');

  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('');
  const [bookingStatus, setBookingStatus] = useState('Booked');
  const [formErrors, setFormErrors] = useState(EMPTY_ERRORS);
  const [submitMessage, setSubmitMessage] = useState('');

  const updateSegment = (index, field, value) => {
    setFlightSegments(prev =>
      prev.map((seg, i) => (i === index ? { ...seg, [field]: value } : seg))
    );
  };

  const addSegment = () => {
    setFlightSegments(prev => [...prev, createEmptyFlightSegment()]);
  };

  const removeSegment = (index) => {
    setFlightSegments(prev => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  };

  const resetFormToEmpty = () => {
    setActiveTab('passenger');
    setPassportNumber('');
    setSurname('');
    setGivenName('');
    setContactNumber('');
    setEmailAddress('');
    setFromAirport('');
    setFromCode('');
    setFromCountry('');
    setToAirport('');
    setToCode('');
    setToCountry('');
    setDepartureAirport('');
    setArrivalAirport('');
    setDepartureDate('');
    setArrivalDate('');
    setDepartureTime('');
    setArrivalTime('');
    setDepartureDay('');
    setArrivalDay('');
    setStops('');
    setConnectingAirports([]);
    setAllowedBags('');
    setBagDetails([]);
    setFlightSegments([createEmptyFlightSegment()]);
    setLayoverAirport('');
    setLayoverTime('');
    setAmount('');
    setCurrency('');
    setBookingStatus('Booked');
    setFormErrors(EMPTY_ERRORS);
    setSubmitMessage('');
  };

  useEffect(() => {
    if (!isOpen) return;

    if (formMode === 'edit' && editingBooking) {
      setPassportNumber(editingBooking.passportNumber || '');
      setSurname(editingBooking.surname || '');
      setGivenName(editingBooking.givenName || '');
      setContactNumber(editingBooking.contactNumber || '');
      setEmailAddress(editingBooking.emailAddress || '');
      setFromAirport(editingBooking.fromAirport || '');
      setFromCode(editingBooking.fromCode || '');
      setFromCountry(editingBooking.fromCountry || '');
      setToAirport(editingBooking.toAirport || '');
      setToCode(editingBooking.toCode || '');
      setToCountry(editingBooking.toCountry || '');
      setDepartureAirport(editingBooking.departureAirport || '');
      setArrivalAirport(editingBooking.arrivalAirport || '');
      setDepartureDate(editingBooking.departureDate || '');
      setArrivalDate(editingBooking.arrivalDate || '');
      setDepartureTime(editingBooking.departureTime || '');
      setArrivalTime(editingBooking.arrivalTime || '');
      setDepartureDay(editingBooking.departureDay || '');
      setArrivalDay(editingBooking.arrivalDay || '');
      setStops(editingBooking.stops ?? '');
      setConnectingAirports(editingBooking.connectingAirports || []);
      setAllowedBags(editingBooking.allowedBags ?? '');
      setBagDetails(editingBooking.bagDetails || []);
      setFlightSegments(
        editingBooking.flightSegments?.length
          ? editingBooking.flightSegments
          : [createEmptyFlightSegment()]
      );
      setLayoverAirport(editingBooking.layoverAirport || '');
      setLayoverTime(editingBooking.layoverTime || '');
      setAmount(editingBooking.amount ?? '');
      setCurrency(editingBooking.currency || '');
      setBookingStatus(editingBooking.bookingStatus || 'Booked');
    } else {
      resetFormToEmpty();
    }
  }, [formMode, editingBooking, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setFormErrors(EMPTY_ERRORS);
    setSubmitMessage('');

    const validSegments = flightSegments
      .filter(s => Object.values(s || {}).some(v => String(v ?? '').trim() !== ''))
      .map(s => ({
        routeFrom: String(s.routeFrom || '').trim(),
        routeTo: String(s.routeTo || '').trim(),
        flightDate: s.flightDate || '',
        departureTime: s.departureTime || '',
        arrivalDate: s.arrivalDate || '',
        arrivalTime: s.arrivalTime || '',
        airline: String(s.airline || '').trim(),
        flightNumber: String(s.flightNumber || '').trim(),
        cabinClass: s.cabinClass || '',
        aircraft: s.aircraft || '',
        flightDuration: s.flightDuration || '',
      }));

    const { stops: autoStops, connectingAirports: autoConnections } =
      deriveTripFromSegments(validSegments);

    const first = validSegments[0] || {};
    const last = validSegments[validSegments.length - 1] || first;

    const payload = {
      passportNumber: passportNumber.trim(),
      surname: surname.trim(),
      givenName: givenName.trim(),
      contactNumber: contactNumber.trim(),
      emailAddress: emailAddress.trim(),
      fromAirport: fromAirport.trim(),
      fromCode: (fromCode.trim() || first.routeFrom || '').trim(),
      fromCountry: fromCountry.trim(),
      toAirport: toAirport.trim(),
      toCode: (toCode.trim() || last.routeTo || '').trim(),
      toCountry: toCountry.trim(),
      departureAirport,
      arrivalAirport,
      departureDate: departureDate || first.flightDate,
      arrivalDate: arrivalDate || last.arrivalDate,
      departureTime: departureTime || first.departureTime,
      arrivalTime: arrivalTime || last.arrivalTime,
      departureDay,
      arrivalDay,
      stops: stops === '' ? autoStops : Number(stops),
      connectingAirports:
        connectingAirports.length > 0 ? connectingAirports : autoConnections,
      adults: 1,
      children: 0,
      infants: 0,
      allowedBags: allowedBags === '' ? 0 : allowedBags,
      bagDetails,
      flightSegments: validSegments,
      layoverAirport: layoverAirport || undefined,
      layoverTime: layoverTime || undefined,
      amount: amount === '' ? 0 : amount,
      currency: (currency || 'USD').trim(),
      bookingStatus,
    };

    await onSave(payload, formMode);
  };

  if (!isOpen) return null;

  const segmentCount = flightSegments.length;
  const pe = formErrors.passenger || {};
  const re = formErrors.route || {};
  const be = formErrors.bags || {};
  const pre = formErrors.pricing || {};
  const tabHasError = {
    passenger: Object.keys(pe).length > 0,
    route:
      Object.keys(re).length > 0 ||
      (formErrors.segments || []).some(s => s && Object.keys(s).length > 0),
    bags: Object.keys(be).length > 0,
    pricing: Object.keys(pre).length > 0,
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col border border-slate-100">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Plane className="w-5 h-5 text-amber-400 rotate-45" />
              {formMode === 'edit' && editingBooking
                ? `Edit Ticket: ${editingBooking.bookingReference}`
                : 'Create New Ticket'}
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Add one or more flight segments for multi-stop routes
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white transition cursor-pointer">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex border-b border-slate-100 bg-slate-50/50">
          {[
            { id: 'passenger', label: '1. Traveler', icon: User },
            { id: 'route', label: '2. Routes & Flights', icon: Plane },
            { id: 'bags', label: '3. Baggage', icon: ShoppingBag },
            { id: 'pricing', label: '4. Pricing', icon: DollarSign },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-3 px-4 text-xs font-semibold flex items-center justify-center gap-2 border-b-2 transition cursor-pointer relative ${
                activeTab === tab.id
                  ? 'border-indigo-600 text-indigo-600 bg-white font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              } ${tabHasError[tab.id] ? 'text-rose-700' : ''}`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
              {tabHasError[tab.id] && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500" title="Has errors" />
              )}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {submitMessage && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium px-4 py-3 rounded-lg">
              {submitMessage}
            </div>
          )}
          {activeTab === 'passenger' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="col-span-2 bg-indigo-50 border-l-4 border-indigo-600 p-3 rounded text-indigo-900 text-xs">
                Type to see suggestions from your previous tickets (names, airports, airlines, etc.).
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">PASSPORT NUMBER</label>
                <SuggestInput listKey="passportNumber" suggestions={suggest} type="text" value={passportNumber} onChange={e => setPassportNumber(e.target.value)} className={`w-full text-sm border rounded px-3 py-2 bg-white ${fieldBorder(pe.passportNumber)}`} />
                <FieldError message={pe.passportNumber} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">SURNAME</label>
                <SuggestInput listKey="surname" suggestions={suggest} type="text" value={surname} onChange={e => setSurname(e.target.value)} className={`w-full text-sm border rounded px-3 py-2 bg-white ${fieldBorder(pe.surname)}`} />
                <FieldError message={pe.surname} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">GIVEN NAME</label>
                <SuggestInput listKey="givenName" suggestions={suggest} type="text" value={givenName} onChange={e => setGivenName(e.target.value)} className={`w-full text-sm border rounded px-3 py-2 bg-white ${fieldBorder(pe.givenName)}`} />
                <FieldError message={pe.givenName} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">PHONE</label>
                <SuggestInput listKey="contactNumber" suggestions={suggest} type="text" value={contactNumber} onChange={e => setContactNumber(e.target.value)} className={`w-full text-sm border rounded px-3 py-2 bg-white ${fieldBorder(pe.contactNumber)}`} />
                <FieldError message={pe.contactNumber} />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-bold text-slate-400 mb-1">EMAIL</label>
                <SuggestInput listKey="emailAddress" suggestions={suggest} type="email" value={emailAddress} onChange={e => setEmailAddress(e.target.value)} className={`w-full text-sm border rounded px-3 py-2 bg-white ${fieldBorder(pe.emailAddress)}`} />
                <FieldError message={pe.emailAddress} />
              </div>
            </div>
          )}

          {activeTab === 'route' && (
            <div className="space-y-5">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-4">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Overall trip</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">FROM AIRPORT</label>
                    <SuggestInput listKey="fromAirport" suggestions={suggest} type="text" value={fromAirport} onChange={e => setFromAirport(e.target.value)} className={`w-full text-xs border rounded px-3 py-2 bg-white ${fieldBorder(re.fromAirport)}`} />
                    <FieldError message={re.fromAirport} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">FROM CODE</label>
                    <SuggestInput listKey="fromCode" suggestions={suggest} type="text" value={fromCode} onChange={e => setFromCode(e.target.value)} className={`w-full text-sm border rounded px-3 py-2 bg-white ${fieldBorder(re.fromCode)}`} placeholder="KHI or any text" />
                    <FieldError message={re.fromCode} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">COUNTRY</label>
                    <SuggestInput listKey="fromCountry" suggestions={suggest} type="text" value={fromCountry} onChange={e => setFromCountry(e.target.value)} className={`w-full text-xs border rounded px-3 py-2 bg-white ${fieldBorder(re.fromCountry)}`} />
                    <FieldError message={re.fromCountry} />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">TO AIRPORT</label>
                    <SuggestInput listKey="toAirport" suggestions={suggest} type="text" value={toAirport} onChange={e => setToAirport(e.target.value)} className={`w-full text-xs border rounded px-3 py-2 bg-white ${fieldBorder(re.toAirport)}`} />
                    <FieldError message={re.toAirport} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">TO CODE</label>
                    <SuggestInput listKey="toCode" suggestions={suggest} type="text" value={toCode} onChange={e => setToCode(e.target.value)} className={`w-full text-sm border rounded px-3 py-2 bg-white ${fieldBorder(re.toCode)}`} placeholder="DXB or any text" />
                    <FieldError message={re.toCode} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">COUNTRY</label>
                    <SuggestInput listKey="toCountry" suggestions={suggest} type="text" value={toCountry} onChange={e => setToCountry(e.target.value)} className={`w-full text-xs border rounded px-3 py-2 bg-white ${fieldBorder(re.toCountry)}`} />
                    <FieldError message={re.toCountry} />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">DEPARTURE TERMINAL</label>
                    <SuggestInput listKey="departureAirport" suggestions={suggest} type="text" value={departureAirport} onChange={e => setDepartureAirport(e.target.value)} className="w-full text-xs border border-slate-200 rounded px-3 py-2 bg-white" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">ARRIVAL TERMINAL</label>
                    <SuggestInput listKey="arrivalAirport" suggestions={suggest} type="text" value={arrivalAirport} onChange={e => setArrivalAirport(e.target.value)} className="w-full text-xs border border-slate-200 rounded px-3 py-2 bg-white" />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-indigo-900 uppercase tracking-wider flex items-center gap-2">
                  <Plane className="w-4 h-4 rotate-45" />
                  Flight segments ({segmentCount})
                </h4>
                <button
                  type="button"
                  onClick={addSegment}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add route
                </button>
              </div>

              <FieldError message={re.segments} />

              {flightSegments.map((seg, index) => {
                const se = formErrors.segments?.[index] || {};
                return (
                <div key={index} className={`border rounded-lg p-4 space-y-3 relative ${Object.keys(se).length ? 'border-rose-300 bg-rose-50/20' : 'border-indigo-200 bg-indigo-50/30'}`}>
                  <div className="flex items-center justify-between border-b border-indigo-100 pb-2">
                    <span className="text-sm font-bold text-indigo-900">
                      Segment {index + 1}: {seg.routeFrom || '???'} → {seg.routeTo || '???'}
                    </span>
                    {flightSegments.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeSegment(index)}
                        className="flex items-center gap-1 text-xs font-bold text-rose-600 hover:text-rose-800 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">FROM (IATA)</label>
                      <SuggestInput listKey="segment.routeFrom" suggestions={suggest} type="text" value={seg.routeFrom} onChange={e => updateSegment(index, 'routeFrom', e.target.value)} className={`w-full text-sm border rounded px-2 py-1.5 bg-white ${fieldBorder(se.routeFrom)}`} />
                      <FieldError message={se.routeFrom} />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">TO (IATA)</label>
                      <SuggestInput listKey="segment.routeTo" suggestions={suggest} type="text" value={seg.routeTo} onChange={e => updateSegment(index, 'routeTo', e.target.value)} className={`w-full text-sm border rounded px-2 py-1.5 bg-white ${fieldBorder(se.routeTo)}`} />
                      <FieldError message={se.routeTo} />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">AIRLINE</label>
                      <SuggestInput listKey="segment.airline" suggestions={suggest} type="text" value={seg.airline} onChange={e => updateSegment(index, 'airline', e.target.value)} className={`w-full text-sm border rounded px-2 py-1.5 bg-white ${fieldBorder(se.airline)}`} />
                      <FieldError message={se.airline} />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">FLIGHT NO.</label>
                      <SuggestInput listKey="segment.flightNumber" suggestions={suggest} type="text" value={seg.flightNumber} onChange={e => updateSegment(index, 'flightNumber', e.target.value)} className={`w-full text-sm border rounded px-2 py-1.5 bg-white font-mono ${fieldBorder(se.flightNumber)}`} />
                      <FieldError message={se.flightNumber} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">DEP DATE</label>
                      <input type="date" value={seg.flightDate} onChange={e => updateSegment(index, 'flightDate', e.target.value)} className={`w-full text-xs border rounded px-2 py-1.5 bg-white ${fieldBorder(se.flightDate)}`} />
                      <FieldError message={se.flightDate} />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">DEP TIME</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="12:30"
                        maxLength={5}
                        value={seg.departureTime}
                        onChange={e =>
                          updateSegment(
                            index,
                            'departureTime',
                            formatHmTimeInput(e.target.value, seg.departureTime)
                          )
                        }
                        className={`w-full text-xs border rounded px-2 py-1.5 bg-white font-mono ${fieldBorder(se.departureTime)}`}
                      />
                      <FieldError message={se.departureTime} />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">ARR DATE</label>
                      <input type="date" value={seg.arrivalDate} onChange={e => updateSegment(index, 'arrivalDate', e.target.value)} className={`w-full text-xs border rounded px-2 py-1.5 bg-white ${fieldBorder(se.arrivalDate)}`} />
                      <FieldError message={se.arrivalDate} />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">ARR TIME</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="18:00"
                        maxLength={5}
                        value={seg.arrivalTime}
                        onChange={e =>
                          updateSegment(
                            index,
                            'arrivalTime',
                            formatHmTimeInput(e.target.value, seg.arrivalTime)
                          )
                        }
                        className={`w-full text-xs border rounded px-2 py-1.5 bg-white font-mono ${fieldBorder(se.arrivalTime)}`}
                      />
                      <FieldError message={se.arrivalTime} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">CABIN CLASS</label>
                      <select value={seg.cabinClass} onChange={e => updateSegment(index, 'cabinClass', e.target.value)} className={`w-full text-xs border rounded px-2 py-1.5 bg-white ${fieldBorder(se.cabinClass)}`}>
                        <option value="">Select</option>
                        <option value="Economy">Economy</option>
                        <option value="Premium Economy">Premium Economy</option>
                        <option value="Business">Business</option>
                        <option value="First Class">First Class</option>
                      </select>
                      <FieldError message={se.cabinClass} />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">AIRCRAFT</label>
                      <SuggestInput listKey="segment.aircraft" suggestions={suggest} type="text" value={seg.aircraft} onChange={e => updateSegment(index, 'aircraft', e.target.value)} className="w-full text-xs border border-slate-200 rounded px-2 py-1.5 bg-white" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">DURATION</label>
                      <SuggestInput listKey="segment.flightDuration" suggestions={suggest} type="text" placeholder="3h 20m" value={seg.flightDuration} onChange={e => updateSegment(index, 'flightDuration', e.target.value)} className="w-full text-xs border border-slate-200 rounded px-2 py-1.5 bg-white" />
                    </div>
                  </div>
                </div>
              );
              })}

              <p className="text-[11px] text-slate-500">
                Stops auto-calculated: <strong>{Math.max(0, segmentCount - 1)}</strong>
                {segmentCount > 1 && ` (connecting: ${flightSegments.slice(0, -1).map(s => s.routeTo).filter(Boolean).join(' → ')})`}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">LAYOVER AIRPORT (optional)</label>
                  <SuggestInput listKey="layoverAirport" suggestions={suggest} type="text" value={layoverAirport} onChange={e => setLayoverAirport(e.target.value)} className="w-full text-sm border border-slate-200 rounded px-3 py-2 bg-white" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">LAYOVER TIME (optional)</label>
                  <SuggestInput listKey="layoverTime" suggestions={suggest} type="text" value={layoverTime} onChange={e => setLayoverTime(e.target.value)} className="w-full text-sm border border-slate-200 rounded px-3 py-2 bg-white" placeholder="2h 30m" />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'bags' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">BAGS ALLOWED</label>
                  <input
                    type="number"
                    value={allowedBags}
                    onChange={e => {
                      if (e.target.value === '') {
                        setAllowedBags('');
                        setBagDetails([]);
                        return;
                      }
                      const cnt = Number(e.target.value);
                      setAllowedBags(cnt);
                      let temp = [...bagDetails];
                      while (temp.length < cnt) temp.push({ type: '', weight: 0 });
                      if (temp.length > cnt) temp = temp.slice(0, cnt);
                      setBagDetails(temp);
                    }}
                    className={`w-full text-sm border rounded px-3 py-2 bg-white ${fieldBorder(be.allowedBags)}`}
                    placeholder="0"
                  />
                  <FieldError message={be.allowedBags} />
                </div>
              </div>
              <div className="space-y-3">
                {bagDetails.map((b, idx) => (
                  <div key={idx} className="flex flex-col gap-1 bg-slate-50 p-3 rounded border border-slate-100">
                    <div className="flex gap-3 items-center">
                      <span className="text-xs font-bold text-slate-400 w-12">Bag {idx + 1}</span>
                      <SuggestInput
                        listKey="bagWeight"
                        suggestions={suggest}
                        type="number"
                        min="0"
                        value={b.weight === 0 ? '' : b.weight}
                        onChange={e => {
                          const u = [...bagDetails];
                          u[idx] = { type: '', weight: e.target.value === '' ? 0 : Number(e.target.value) };
                          setBagDetails(u);
                        }}
                        className={`w-24 text-xs border rounded px-2 py-1 bg-white ${fieldBorder(be[`bag_${idx}_weight`])}`}
                        placeholder="23"
                      />
                      <span className="text-xs font-bold text-slate-500">kg</span>
                    </div>
                    <FieldError message={be[`bag_${idx}_weight`]} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'pricing' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">TOTAL AMOUNT</label>
                <input type="number" min="0" step="0.01" value={amount} onChange={e => setAmount(e.target.value === '' ? '' : Number(e.target.value))} className={`w-full text-sm font-bold border rounded px-3 py-2 bg-white ${fieldBorder(pre.amount)}`} placeholder="0.00" />
                <FieldError message={pre.amount} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">CURRENCY</label>
                <SuggestInput listKey="currency" suggestions={suggest} type="text" value={currency} onChange={e => setCurrency(e.target.value)} className={`w-full text-sm border rounded px-3 py-2 bg-white ${fieldBorder(pre.currency)}`} placeholder="USD, PKR, etc." />
                <FieldError message={pre.currency} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">STATUS</label>
                <select value={bookingStatus} onChange={e => setBookingStatus(e.target.value)} className="w-full text-sm border border-slate-200 rounded px-3 py-2 bg-white">
                  <option value="Booked">Booked</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Pending">Pending</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
              <div className="col-span-2 bg-slate-50 p-4 rounded-lg border border-slate-200">
                <span className="text-xs font-bold text-indigo-900 block mb-2">Route summary</span>
                <div className="space-y-1">
                  {flightSegments.map((seg, i) => (
                    <div key={i} className="text-xs text-slate-700 font-medium">
                      {i + 1}. {seg.routeFrom || '—'} → {seg.routeTo || '—'}
                      {seg.airline && ` · ${seg.airline} ${seg.flightNumber || ''}`}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </form>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs text-slate-400">All fields optional — save with any text you enter</span>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2 text-slate-700 text-xs font-bold rounded border border-slate-300 hover:bg-slate-200 cursor-pointer">
              Cancel
            </button>
            <button type="button" onClick={handleSubmit} className="px-5 py-2 bg-indigo-600 hover:bg-slate-900 text-white text-xs font-bold rounded flex items-center gap-1.5 cursor-pointer">
              <Plane className="w-4 h-4 rotate-45" />
              {formMode === 'edit' ? 'Save changes' : 'Save ticket'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
