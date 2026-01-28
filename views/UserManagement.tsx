import React, { useState, useMemo, useEffect } from 'react';
import { User, UserRole } from '../types';
import { MOCK_WAREHOUSES, ICONS } from '../constants';

interface UserManagementProps {
  currentUser: User;
}

const INITIAL_USERS: User[] = [
  { id: 1, name: 'Root Administrator', email: 'admin@hzims.com', role: UserRole.ADMIN, isActive: true, department: 'IT Infrastructure', lastLogin: new Date().toISOString() },
  { id: 2, name: 'Main Hub Manager', email: 'manager1@hzims.com', role: UserRole.MANAGER, isActive: true, department: 'Operations', lastLogin: new Date().toISOString(), assignedWarehouseId: 1 },
  { id: 3, name: 'Industrial Center Manager', email: 'manager2@hzims.com', role: UserRole.MANAGER, isActive: true, department: 'Logistics', lastLogin: new Date().toISOString(), assignedWarehouseId: 2 },
  { id: 4, name: 'South Gateway Manager', email: 'manager3@hzims.com', role: UserRole.MANAGER, isActive: true, department: 'Supply Chain', lastLogin: new Date().toISOString(), assignedWarehouseId: 3 },
  { id: 5, name: 'Terminal Operator 1A', email: 'wh1-a@hzims.com', role: UserRole.WAREHOUSE, isActive: true, department: 'Inventory', lastLogin: new Date().toISOString(), assignedWarehouseId: 1 },
  { id: 6, name: 'Terminal Operator 2A', email: 'wh2-a@hzims.com', role: UserRole.WAREHOUSE, isActive: true, department: 'Inventory', lastLogin: new Date().toISOString(), assignedWarehouseId: 2 },
  { id: 7, name: 'Terminal Operator 3A', email: 'wh3-a@hzims.com', role: UserRole.WAREHOUSE, isActive: true, department: 'Inventory', lastLogin: new Date().toISOString(), assignedWarehouseId: 3 },
];

const UserManagement: React.FC<UserManagementProps> = ({ currentUser }) => {
  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('hzims_mock_users_full');
    return saved ? JSON.parse(saved) : INITIAL_USERS;
  });
  
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState<boolean>(false);
  const [modalMode, setModalMode] = useState<'NEW' | 'EXISTING'>('NEW');
  
  const [formData, setFormData] = useState({
    selectedUserId: '',
    name: '',
    email: '',
    password: '',
    role: UserRole.WAREHOUSE,
    department: '',
    assignedWarehouseId: currentUser.assignedWarehouseId?.toString() || '',
    isActive: true
  });

  // Persist registry changes for simulation reality
  useEffect(() => {
    localStorage.setItem('hzims_mock_users_full', JSON.stringify(users));
  }, [users]);

  // Filter users that current session lead can manage
  const manageableUsers = useMemo(() => {
    return users.filter(u => {
      if (currentUser.role === UserRole.ADMIN) return true;
      // Managers manage their terminal staff + themselves
      return u.assignedWarehouseId === currentUser.assignedWarehouseId;
    });
  }, [users, currentUser]);

  const handleUserSelect = (userId: string) => {
    const user = users.find(u => u.id === Number(userId));
    if (user) {
      setFormData({
        ...formData,
        selectedUserId: userId,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department || '',
        assignedWarehouseId: user.assignedWarehouseId?.toString() || '',
        isActive: user.isActive,
        password: user.password || '••••••••' // Mask for security
      });
    }
  };

  const resetForm = () => {
    setFormData({
      selectedUserId: '',
      name: '',
      email: '',
      password: '',
      role: UserRole.WAREHOUSE,
      department: '',
      assignedWarehouseId: currentUser.assignedWarehouseId?.toString() || '',
      isActive: true
    });
  };

  const openProvisioning = () => {
    resetForm();
    setModalMode('NEW');
    setShowModal(true);
  };

  const openGovernance = (userId?: string) => {
    resetForm();
    setModalMode('EXISTING');
    if (userId) handleUserSelect(userId);
    setShowModal(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (modalMode === 'NEW') {
      const id = Date.now();
      const finalRole = currentUser.role === UserRole.MANAGER ? UserRole.WAREHOUSE : formData.role;
      const finalWhId = currentUser.role === UserRole.MANAGER ? currentUser.assignedWarehouseId : (formData.assignedWarehouseId ? Number(formData.assignedWarehouseId) : undefined);

      const addedUser: User = {
        id,
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: finalRole as UserRole,
        isActive: true,
        department: formData.department,
        assignedWarehouseId: finalWhId,
      };
      setUsers(prev => [addedUser, ...prev]);
      alert(`Terminal Provisioning Executed: operator ${formData.name} linked to hub database.`);
    } else {
      const targetId = Number(formData.selectedUserId);
      const targetUser = users.find(u => u.id === targetId);

      if (targetUser?.email === currentUser.email && formData.isActive === false) {
        alert("Security Override Blocked: You cannot suspend your own administrative session.");
        return;
      }

      setUsers(prev => prev.map(u => u.id === targetId ? { 
        ...u, 
        name: formData.name, // Usually readonly in governance but allowed if lead edits
        department: formData.department,
        assignedWarehouseId: formData.assignedWarehouseId ? Number(formData.assignedWarehouseId) : undefined,
        isActive: formData.isActive,
        role: currentUser.role === UserRole.ADMIN ? (formData.role as UserRole) : u.role
      } : u));
      alert(`Identity Governance Record Committed for ${formData.name}.`);
    }

    setShowModal(false);
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch = u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          u.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (currentUser.role === UserRole.MANAGER) {
       return matchesSearch && (u.assignedWarehouseId === currentUser.assignedWarehouseId || u.email === currentUser.email);
    }
    return matchesSearch;
  });

  const isLead = currentUser.role === UserRole.ADMIN || currentUser.role === UserRole.MANAGER;

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-1000">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Terminal Identity</h2>
          <p className="text-slate-500 font-bold text-xs uppercase tracking-[0.25em] mt-3">
            {currentUser.role === UserRole.ADMIN ? 'Enterprise Governance Control' : `Hub Terminal Workforce Control (${MOCK_WAREHOUSES.find(w => w.id === currentUser.assignedWarehouseId)?.name})`}
          </p>
        </div>
        <div className="flex flex-wrap gap-4">
          <input 
            type="text"
            placeholder="Search Operators..."
            className="bg-white border-2 border-slate-100 rounded-2xl px-6 py-4 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-50 outline-none transition-all w-80 shadow-sm"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
          {isLead && (
            <button 
              onClick={openProvisioning}
              className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all shadow-xl shadow-blue-200 flex items-center gap-3"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
              Manage Personnel
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-[3.5rem] border border-slate-100 shadow-2xl shadow-slate-200/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] border-b border-slate-100">
                <th className="px-10 py-8">Operator Profile</th>
                <th className="px-10 py-8">Dept / Terminal</th>
                <th className="px-10 py-8 text-center">Clearance</th>
                <th className="px-10 py-8">Status</th>
                <th className="px-10 py-8 text-right">System Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredUsers.length === 0 ? (
                <tr><td colSpan={5} className="py-24 text-center text-slate-300 font-black uppercase tracking-widest text-xs italic">Operational registry clear</td></tr>
              ) : (
                filteredUsers.map(u => (
                  <tr key={u.id} className="group hover:bg-slate-50/80 transition-all">
                    <td className="px-10 py-8">
                      <div className="flex items-center gap-5">
                        <div className="w-14 h-14 rounded-3xl bg-slate-900 flex items-center justify-center text-white text-lg font-black ring-4 ring-slate-100 shadow-xl">
                          {u.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-base font-black text-slate-900 tracking-tight">{u.name}</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-10 py-8">
                      <p className="text-sm font-black text-slate-700">{u.department || 'Infrastructure'}</p>
                      {u.assignedWarehouseId && (
                        <p className="text-[10px] text-blue-600 font-black uppercase tracking-tighter mt-1">
                          Terminal: {MOCK_WAREHOUSES.find(w => w.id === u.assignedWarehouseId)?.name}
                        </p>
                      )}
                    </td>
                    <td className="px-10 py-8 text-center">
                      <span className="bg-slate-100 text-slate-500 px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-10 py-8">
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${u.isActive ? 'bg-emerald-500 shadow-[0_0_12px_#10b981]' : 'bg-rose-500 shadow-[0_0_12px_#ef4444]'}`}></div>
                        <span className={`text-[10px] font-black uppercase tracking-widest ${u.isActive ? 'text-emerald-600' : 'text-rose-500'}`}>
                          {u.isActive ? 'Authorized' : 'Suspended'}
                        </span>
                      </div>
                    </td>
                    <td className="px-10 py-8 text-right">
                      <button 
                        onClick={() => openGovernance(u.id.toString())}
                        className="p-4 rounded-2xl bg-slate-100 text-slate-400 hover:bg-blue-600 hover:text-white transition-all opacity-0 group-hover:opacity-100 shadow-lg"
                        title="Edit Operator Governance"
                      >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-xl p-4">
          <div className="bg-white rounded-[3.5rem] w-full max-w-2xl shadow-2xl animate-in zoom-in duration-500 overflow-hidden">
            <div className="flex border-b border-slate-100">
              <button 
                onClick={() => { setModalMode('NEW'); resetForm(); }}
                className={`flex-1 py-10 text-xs font-black uppercase tracking-widest transition-all ${modalMode === 'NEW' ? 'bg-white text-blue-600 border-b-8 border-blue-600' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
              >
                New Staff Provisioning
              </button>
              <button 
                onClick={() => { setModalMode('EXISTING'); resetForm(); }}
                className={`flex-1 py-10 text-xs font-black uppercase tracking-widest transition-all ${modalMode === 'EXISTING' ? 'bg-white text-blue-600 border-b-8 border-blue-600' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
              >
                Personnel Governance
              </button>
            </div>

            <div className="p-12 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
              <div>
                <h3 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">
                  {modalMode === 'NEW' ? 'Operator Provisioning' : 'Identity Governance Registry'}
                </h3>
                <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mt-2">Authorized Access Interface • Level 04 Security</p>
              </div>
              <button onClick={() => setShowModal(false)} className="bg-white p-5 rounded-2xl hover:bg-slate-200 transition-all shadow-sm border border-slate-100">
                <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            
            <form onSubmit={handleFormSubmit} className="p-12 space-y-8 max-h-[60vh] overflow-y-auto scrollbar-none">
              {modalMode === 'EXISTING' && (
                <div className="animate-in slide-in-from-top-4">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block px-1">Select Identity (Searchable Dropdown)</label>
                  <select 
                    required
                    className="w-full bg-slate-50 border-4 border-slate-100 rounded-[1.5rem] px-8 py-6 text-sm font-black text-slate-800 outline-none focus:border-blue-100 focus:bg-white transition-all appearance-none"
                    value={formData.selectedUserId}
                    onChange={e => handleUserSelect(e.target.value)}
                  >
                    <option value="">-- Choose Operator to Manage --</option>
                    {manageableUsers.map(u => (
                      <option key={u.id} value={u.id}>{u.name} — {u.email}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block px-1">Full Identity Name</label>
                  <input 
                    type="text" required
                    readOnly={modalMode === 'EXISTING'}
                    className={`w-full bg-slate-50 border-none rounded-[1.5rem] px-8 py-5 text-sm font-black text-slate-800 outline-none ${modalMode === 'EXISTING' ? 'opacity-60 cursor-not-allowed' : 'focus:ring-4 focus:ring-blue-50'}`}
                    value={formData.name}
                    onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block px-1">Enterprise Email Node</label>
                  <input 
                    type="email" required
                    readOnly={modalMode === 'EXISTING'}
                    className={`w-full bg-slate-50 border-none rounded-[1.5rem] px-8 py-5 text-sm font-black text-slate-800 outline-none ${modalMode === 'EXISTING' ? 'opacity-60 cursor-not-allowed' : 'focus:ring-4 focus:ring-blue-50'}`}
                    value={formData.email}
                    onChange={e => setFormData(p => ({ ...p, email: e.target.value }))}
                  />
                </div>
              </div>

              {modalMode === 'NEW' && (
                <div className="animate-in slide-in-from-bottom-4">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block px-1">Terminal Security Key (Password)</label>
                  <input 
                    type="password" required
                    className="w-full bg-slate-50 border-none rounded-[1.5rem] px-8 py-5 text-sm font-black text-slate-800 outline-none focus:ring-4 focus:ring-blue-50"
                    placeholder="Define strong operator password..."
                    value={formData.password}
                    onChange={e => setFormData(p => ({ ...p, password: e.target.value }))}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block px-1">System Clearance</label>
                  <select 
                    disabled={currentUser.role === UserRole.MANAGER}
                    className="w-full bg-slate-50 border-none rounded-[1.5rem] px-8 py-5 text-sm font-black text-slate-800 outline-none disabled:opacity-50"
                    value={formData.role}
                    onChange={e => setFormData(p => ({ ...p, role: e.target.value as UserRole }))}
                  >
                    {Object.values(UserRole).map(role => <option key={role} value={role}>{role}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block px-1">Operational Unit (Dept)</label>
                  <input 
                    type="text" required
                    className="w-full bg-slate-50 border-none rounded-[1.5rem] px-8 py-5 text-sm font-black text-slate-800 outline-none focus:ring-4 focus:ring-blue-50"
                    value={formData.department}
                    onChange={e => setFormData(p => ({ ...p, department: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block px-1">Terminal Hub Assignment</label>
                  <select 
                    disabled={currentUser.role === UserRole.MANAGER}
                    className="w-full bg-slate-50 border-none rounded-[1.5rem] px-8 py-5 text-sm font-black text-slate-800 outline-none disabled:opacity-50"
                    value={formData.assignedWarehouseId}
                    onChange={e => setFormData(p => ({ ...p, assignedWarehouseId: e.target.value }))}
                  >
                    <option value="">-- No Hub Node --</option>
                    {MOCK_WAREHOUSES.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block px-1">Operational Authorization Status</label>
                  <select 
                    className="w-full bg-slate-50 border-none rounded-[1.5rem] px-8 py-5 text-sm font-black text-slate-800 outline-none focus:ring-4 focus:ring-blue-50"
                    value={formData.isActive ? 'true' : 'false'}
                    onChange={e => setFormData(p => ({ ...p, isActive: e.target.value === 'true' }))}
                  >
                    <option value="true">Active / Authorized Access</option>
                    <option value="false">Suspended / Terminal Locked</option>
                  </select>
                </div>
              </div>

              <button 
                type="submit"
                className="w-full bg-slate-900 hover:bg-black text-white py-8 rounded-[2rem] font-black text-xs uppercase tracking-widest transition-all mt-6 shadow-2xl active:scale-95"
              >
                {modalMode === 'NEW' ? 'Execute Provisioning Signal' : 'Commit Governance Registry Update'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;