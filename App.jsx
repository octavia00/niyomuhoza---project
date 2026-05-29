// App.js - Single-file Frontend with Responsive Tailwind UI & Dual Auth Forms
import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, Navigate } from 'react-router-dom';
import axios from 'axios';

const BASE_URL = 'http://localhost:5000/api';

// Shared Layout Wrapper Component with Responsive Navigation Menu Bar
const Layout = ({ children, handleLogout }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <nav className="bg-indigo-700 text-white shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center">
          <span className="text-xl font-black tracking-wider">SIMS PANEL</span>
          <button className="sm:hidden text-2xl focus:outline-none" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
          <div className={`${menuOpen ? 'flex' : 'hidden'} sm:flex flex-col sm:flex-row absolute sm:static top-12 left-0 w-full sm:w-auto bg-indigo-700 sm:bg-transparent p-4 sm:p-0 space-y-3 sm:space-y-0 sm:space-x-6 text-sm font-semibold transition-all`}>
            <Link to="/spareparts" className="hover:text-indigo-200">SparePart</Link>
            <Link to="/stockin" className="hover:text-indigo-200">StockIn</Link>
            <Link to="/stockout" className="hover:text-indigo-200">StockOut</Link>
            <Link to="/reports" className="hover:text-indigo-200">Reports</Link>
            <button onClick={handleLogout} className="bg-red-500 hover:bg-red-600 px-3 py-1 rounded text-left sm:text-center">Logout</button>
          </div>
        </div>
      </nav>
      <main className="p-4 md:p-8 flex-grow max-w-7xl w-full mx-auto">{children}</main>
    </div>
  );
};

// Auth Component (Handles both Login and Registration toggles)
const AuthForm = ({ setAuthToken }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const wipeFields = () => {
    setUsername('');
    setPassword('');
  };

  const handleAuth = (e) => {
    e.preventDefault();
    if (isRegister) {
      // Registration Request
      axios.post(`${BASE_URL}/register`, { username, password })
        .then(() => {
          alert('Registration successful! Please login.');
          setIsRegister(false);
          setPassword('');
        })
        .catch(err => alert(err.response?.data?.error || 'Registration failed.'));
    } else {
      // Login Request
      axios.post(`${BASE_URL}/login`, { username, password })
        .then(res => {
          localStorage.setItem('token', res.data.token);
          setAuthToken(res.data.token);
          navigate('/spareparts');
        })
        .catch(() => alert('Invalid authentication credentials.'));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 p-4">
      <form onSubmit={handleAuth} className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-md">
        <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">
          {isRegister ? 'Create SIMS Account' : 'SIMS Secure Login'}
        </h2>
        <div className="mb-4">
          <label className="block text-gray-700 font-bold mb-2 text-sm">Username</label>
          <input type="text" className="w-full border p-2.5 rounded focus:ring-2 focus:ring-indigo-500 outline-none" value={username} onChange={e => setUsername(e.target.value)} required />
        </div>
        <div className="mb-6">
          <label className="block text-gray-700 font-bold mb-2 text-sm">Password</label>
          <input type="password" className="w-full border p-2.5 rounded focus:ring-2 focus:ring-indigo-500 outline-none" value={password} onChange={e => setPassword(e.target.value)} required />
        </div>
        <button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded transition">
          {isRegister ? 'Register Account' : 'Access System'}
        </button>
        <div className="mt-4 text-center">
          <button type="button" onClick={() => { setIsRegister(!isRegister); wipeFields(); }} className="text-sm text-indigo-600 hover:underline">
            {isRegister ? 'Already have an account? Sign In' : 'Need an account? Register here'}
          </button>
        </div>
      </form>
    </div>
  );
};

// SparePart View Component (Insert & Read Table)
const SpareParts = () => {
  const [parts, setParts] = useState([]);
  const [form, setForm] = useState({ Name: '', Category: '', Quantity: '', UnitPrice: '' });
  const token = localStorage.getItem('token');

  const getParts = () => {
    axios.get(`${BASE_URL}/spareparts`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setParts(res.data))
      .catch(err => console.error(err));
  };

  useEffect(() => { getParts(); }, []);

  const savePart = (e) => {
    e.preventDefault();
    axios.post(`${BASE_URL}/spareparts`, form, { headers: { Authorization: `Bearer ${token}` } })
      .then(() => { getParts(); setForm({ Name: '', Category: '', Quantity: '', UnitPrice: '' }); })
      .catch(err => alert(err.response?.data?.error || 'Error saving spare part.'));
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <form onSubmit={savePart} className="bg-white p-6 rounded-lg shadow h-fit space-y-4">
        <h3 className="text-lg font-bold text-indigo-700 border-b pb-2">New Spare Part Registration</h3>
        <input type="text" placeholder="Part Name" className="w-full border p-2 rounded" value={form.Name} onChange={e => setForm({...form, Name: e.target.value})} required />
        <input type="text" placeholder="Category" className="w-full border p-2 rounded" value={form.Category} onChange={e => setForm({...form, Category: e.target.value})} required />
        <input type="number" placeholder="Initial Quantity" className="w-full border p-2 rounded" value={form.Quantity} onChange={e => setForm({...form, Quantity: e.target.value})} required />
        <input type="number" step="0.01" placeholder="Unit Price" className="w-full border p-2 rounded" value={form.UnitPrice} onChange={e => setForm({...form, UnitPrice: e.target.value})} required />
        <button className="w-full bg-green-600 hover:bg-green-700 text-white p-2 rounded font-bold transition">Save Product</button>
      </form>
      <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow overflow-x-auto">
        <h3 className="text-lg font-bold mb-4 text-gray-800">Current Catalog Registry</h3>
        <table className="w-full border text-left text-sm">
          <thead className="bg-gray-100">
            <tr><th className="p-3 border">Name</th><th className="p-3 border">Category</th><th className="p-3 border">Stock Level</th><th className="p-3 border">Unit Price</th><th className="p-3 border">Total Asset</th></tr>
          </thead>
          <tbody>
            {parts.map(p => <tr key={p.id} className="border-b hover:bg-gray-50"><td className="p-3 border">{p.Name}</td><td className="p-3 border">{p.Category}</td><td className="p-3 border">{p.Quantity}</td><td className="p-3 border">${p.UnitPrice}</td><td className="p-3 border">${p.TotalPrice}</td></tr>)}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// StockIn View Component (Insert & Read Table)
const StockIn = () => {
  const [parts, setParts] = useState([]);
  const [ins, setIns] = useState([]);
  const [form, setForm] = useState({ SparePartID: '', StockInQuantity: '', StockInDate: '' });
  const token = localStorage.getItem('token');

  const synchronizeInRecords = () => {
    axios.get(`${BASE_URL}/spareparts`, { headers: { Authorization: `Bearer ${token}` } }).then(res => setParts(res.data));
    axios.get(`${BASE_URL}/stockin`, { headers: { Authorization: `Bearer ${token}` } }).then(res => setIns(res.data));
  };

  useEffect(() => { synchronizeInRecords(); }, []);

  const saveStockIn = (e) => {
    e.preventDefault();
    axios.post(`${BASE_URL}/stockin`, form, { headers: { Authorization: `Bearer ${token}` } })
      .then(() => {
        synchronizeInRecords();
        setForm({ SparePartID: '', StockInQuantity: '', StockInDate: '' });
      })
      .catch(err => alert(err.response?.data?.error || 'Error processing Stock-In.'));
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <form onSubmit={saveStockIn} className="bg-white p-6 rounded-lg shadow h-fit space-y-4">
        <h3 className="text-lg font-bold text-indigo-700 border-b pb-2">Log Inward Supply Shipment</h3>
        <select className="w-full border p-2 rounded" value={form.SparePartID} onChange={e => setForm({...form, SparePartID: e.target.value})} required>
          <option value="">Select Spare Part</option>
          {parts.map(p => <option key={p.id} value={p.id}>{p.Name}</option>)}
        </select>
        <input type="number" placeholder="Inward Quantity" className="w-full border p-2 rounded" value={form.StockInQuantity} onChange={e => setForm({...form, StockInQuantity: e.target.value})} required />
        <input type="date" className="w-full border p-2 rounded" value={form.StockInDate} onChange={e => setForm({...form, StockInDate: e.target.value})} required />
        <button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded font-bold transition">Commit Log</button>
      </form>
      <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow overflow-x-auto">
        <h3 className="text-lg font-bold mb-4 text-gray-800">Procurement Intake Logs</h3>
        <table className="w-full border text-left text-sm">
          <thead className="bg-gray-100">
            <tr><th className="p-3 border">Part Name</th><th className="p-3 border">Quantity Added</th><th className="p-3 border">Log Date</th></tr>
          </thead>
          <tbody>
            {ins.map(i => <tr key={i.id} className="border-b hover:bg-gray-50"><td className="p-3 border">{i.Name}</td><td className="p-3 border">{i.StockInQuantity}</td><td className="p-3 border">{new Date(i.StockInDate).toLocaleDateString()}</td></tr>)}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// StockOut Management View Component (Full CRUD System Capabilities)
const StockOut = () => {
  const [parts, setParts] = useState([]);
  const [outs, setOuts] = useState([]);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ SparePartID: '', StockOutQuantity: '', StockOutUnitPrice: '', StockOutDate: '' });
  const token = localStorage.getItem('token');

  const synchronizeData = () => {
    axios.get(`${BASE_URL}/spareparts`, { headers: { Authorization: `Bearer ${token}` } }).then(res => setParts(res.data));
    axios.get(`${BASE_URL}/stockout`, { headers: { Authorization: `Bearer ${token}` } }).then(res => setOuts(res.data));
  };
  
  useEffect(() => { synchronizeData(); }, []);

  const saveStockOut = (e) => {
    e.preventDefault();
    if (editId) {
      axios.put(`${BASE_URL}/stockout/${editId}`, form, { headers: { Authorization: `Bearer ${token}` } })
        .then(() => { setEditId(null); wipeForm(); synchronizeData(); })
        .catch(err => alert(err.response?.data?.error || 'Update failed.'));
    } else {
      axios.post(`${BASE_URL}/stockout`, form, { headers: { Authorization: `Bearer ${token}` } })
        .then(() => { wipeForm(); synchronizeData(); })
        .catch(err => alert(err.response?.data?.error || 'Outtake request failed.'));
    }
  };

  const wipeForm = () => setForm({ SparePartID: '', StockOutQuantity: '', StockOutUnitPrice: '', StockOutDate: '' });
  
  const setupEditMode = (o) => {
    setEditId(o.id);
    setForm({ SparePartID: o.SparePartID, StockOutQuantity: o.StockOutQuantity, StockOutUnitPrice: o.StockOutUnitPrice, StockOutDate: o.StockOutDate.substring(0, 10) });
  };

  const dropRecord = (id) => {
    if (window.confirm("Remove outtake line permanently?")) {
      axios.delete(`${BASE_URL}/stockout/${id}`, { headers: { Authorization: `Bearer ${token}` } }).then(() => synchronizeData());
    }
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <form onSubmit={saveStockOut} className="bg-white p-6 rounded-lg shadow h-fit space-y-4">
        <h3 className="text-lg font-bold text-indigo-700 border-b pb-2">{editId ? "Modify Transaction" : "Record Outward Release"}</h3>
        <select className="w-full border p-2 rounded" value={form.SparePartID} onChange={e => setForm({...form, SparePartID: e.target.value})} disabled={!!editId} required>
          <option value="">Select Spare Part</option>
          {parts.map(p => <option key={p.id} value={p.id}>{p.Name}</option>)}
        </select>
        <input type="number" placeholder="Outflow Quantity" className="w-full border p-2 rounded" value={form.StockOutQuantity} onChange={e => setForm({...form, StockOutQuantity: e.target.value})} required />
        <input type="number" step="0.01" placeholder="Selling Price" className="w-full border p-2 rounded" value={form.StockOutUnitPrice} onChange={e => setForm({...form, StockOutUnitPrice: e.target.value})} required />
        <input type="date" className="w-full border p-2 rounded" value={form.StockOutDate} onChange={e => setForm({...form, StockOutDate: e.target.value})} required />
        <div className="flex space-x-2">
          <button className="flex-grow bg-amber-600 hover:bg-amber-700 text-white p-2 rounded font-bold transition">{editId ? "Update Transaction" : "Log Issue"}</button>
          {editId && <button type="button" onClick={() => { setEditId(null); wipeForm(); }} className="bg-gray-400 p-2 text-white rounded">Reset</button>}
        </div>
      </form>
      <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow overflow-x-auto">
        <h3 className="text-lg font-bold mb-4 text-gray-800">Outbound Ledger Control Board</h3>
        <table className="w-full border text-left text-sm">
          <thead className="bg-gray-100">
            <tr><th className="p-3 border">Name</th><th className="p-3 border">Qty Issued</th><th className="p-3 border">Out Unit Val</th><th className="p-3 border">Total Line Price</th><th className="p-3 border">Actions</th></tr>
          </thead>
          <tbody>
            {outs.map(o => (
              <tr key={o.id} className="border-b hover:bg-gray-50">
                <td className="p-3 border">{o.Name}</td>
                <td className="p-3 border">{o.StockOutQuantity}</td>
                <td className="p-3 border">${o.StockOutUnitPrice}</td>
                <td className="p-3 border">${o.StockOutTotalPrice}</td>
                <td className="p-3 border space-x-1.5">
                  <button onClick={() => setupEditMode(o)} className="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded text-xs">Edit</button>
                  <button onClick={() => dropRecord(o.id)} className="bg-red-500 hover:bg-red-600 text-white px-2 py-1 rounded text-xs">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// Summary Reports View Component
const Reports = () => {
  const [metrics, setMetrics] = useState({ inventoryCount: 0, overallAssetVal: 0 });
  const token = localStorage.getItem('token');

  useEffect(() => {
    axios.get(`${BASE_URL}/spareparts`, { headers: { Authorization: `Bearer ${token}` } }).then(res => {
      const totalVal = res.data.reduce((sum, item) => sum + parseFloat(item.TotalPrice || 0), 0);
      setMetrics({ inventoryCount: res.data.length, overallAssetVal: totalVal });
    });
  }, []);

  return (
    <div className="bg-white p-6 rounded-lg shadow max-w-xl mx-auto space-y-4">
      <h2 className="text-xl font-bold text-indigo-700 border-b pb-2">System Performance Report</h2>
      <div className="flex justify-between items-center bg-gray-50 p-4 rounded border">
        <span className="font-semibold text-gray-700">Total Monitored SKUs</span>
        <span className="text-2xl font-bold text-gray-900">{metrics.inventoryCount} items</span>
      </div>
      <div className="flex justify-between items-center bg-gray-50 p-4 rounded border">
        <span className="font-semibold text-gray-700">Total Inventory Net Asset Worth</span>
        <span className="text-2xl font-bold text-green-600">${metrics.overallAssetVal.toFixed(2)}</span>
      </div>
    </div>
  );
};

// Master Routing Gateway Root Engine
const App = () => {
  const [authToken, setAuthToken] = useState(localStorage.getItem('token'));
  const runLogout = () => { setAuthToken(null); localStorage.removeItem('token'); };

  return (
    <Router>
      <Routes>
        <Route path="/login" element={!authToken ? <AuthForm setAuthToken={setAuthToken} /> : <Navigate to="/spareparts" />} />
        <Route path="/spareparts" element={authToken ? <Layout handleLogout={runLogout}><SpareParts /></Layout> : <Navigate to="/login" />} />
        <Route path="/stockin" element={authToken ? <Layout handleLogout={runLogout}><StockIn /></Layout> : <Navigate to="/login" />} />
        <Route path="/stockout" element={authToken ? <Layout handleLogout={runLogout}><StockOut /></Layout> : <Navigate to="/login" />} />
        <Route path="/reports" element={authToken ? <Layout handleLogout={runLogout}><Reports /></Layout> : <Navigate to="/login" />} />
        <Route path="*" element={<Navigate to={authToken ? "/spareparts" : "/login"} />} />
      </Routes>
    </Router>
  );
};

export default App;