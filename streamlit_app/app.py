import streamlit as st
import requests
import pandas as pd

# Configure the page
st.set_page_config(
    page_title="WelfareAI Dashboard",
    page_icon="🛡️",
    layout="wide",
    initial_sidebar_state="expanded"
)

# API Configuration
API_BASE_URL = "http://127.0.0.1:8000"

def fetch_data(endpoint, method="GET", payload=None):
    """Helper to fetch data from the FastAPI backend."""
    try:
        url = f"{API_BASE_URL}{endpoint}"
        if method == "GET":
            response = requests.get(url)
        elif method == "POST":
            response = requests.post(url, json=payload)
        
        if response.status_code == 200:
            return response.json()
        else:
            st.error(f"Error fetching data from {endpoint}: {response.status_code}")
            return None
    except requests.exceptions.ConnectionError:
        st.error(f"Could not connect to backend at {API_BASE_URL}. Ensure it is running.")
        return None

# ==========================================
# SIDEBAR
# ==========================================
st.sidebar.title("🛡️ WelfareAI")
st.sidebar.markdown("AI-Based Predictive Personnel Welfare System")

# Navigation
page = st.sidebar.radio(
    "Navigation", 
    ["Overview", "Personnel Directory", "Mission Command", "Risk Simulation", "Audit Logs"]
)

st.sidebar.divider()
st.sidebar.markdown("**System Status**")
health = fetch_data("/api/health")
if health:
    st.sidebar.success("🟢 Backend Online")
else:
    st.sidebar.error("🔴 Backend Offline")

# ==========================================
# MAIN CONTENT
# ==========================================
st.title(page)

if page == "Overview":
    st.markdown("### Command Readiness Overview")
    readiness = fetch_data("/api/command/readiness")
    
    if readiness:
        col1, col2, col3, col4 = st.columns(4)
        
        with col1:
            st.metric("Total Personnel", readiness.get("total_personnel", 0))
        with col2:
            st.metric("Deployable", readiness.get("deployable", 0), delta="Ready", delta_color="normal")
        with col3:
            st.metric("Standby", readiness.get("standby", 0), delta="Reserve", delta_color="off")
        with col4:
            st.metric("Restricted", readiness.get("restricted", 0), delta="-Action Required", delta_color="inverse")
            
    st.divider()
    
    st.markdown("### Active Missions")
    missions_data = fetch_data("/api/command/missions")
    if missions_data and "missions" in missions_data:
        missions = missions_data["missions"]
        if missions:
            df_missions = pd.DataFrame(missions)
            st.dataframe(df_missions, use_container_width=True)
        else:
            st.info("No active missions.")


elif page == "Personnel Directory":
    personnel_data = fetch_data("/api/personnel")
    
    if personnel_data and "personnel" in personnel_data:
        personnel = personnel_data["personnel"]
        
        # Display as a dataframe
        st.markdown("### Personnel List")
        df_personnel = pd.DataFrame(personnel)
        st.dataframe(df_personnel, use_container_width=True)
        
        st.divider()
        st.markdown("### Personnel Risk Profiles")
        
        # Select personnel for risk profile
        personnel_ids = [p["id"] for p in personnel]
        selected_id = st.selectbox("Select Personnel ID to view Risk Profile", personnel_ids)
        
        if selected_id:
            risk_data = fetch_data(f"/api/personnel/{selected_id}/risk")
            if risk_data:
                col1, col2 = st.columns([1, 2])
                with col1:
                    st.metric("Risk Score", risk_data.get("risk_score", 0))
                    st.markdown(f"**Risk Level:** {risk_data.get('risk_level', 'Unknown')}")
                    st.markdown(f"**Trend:** {risk_data.get('trend', 'Unknown')}")
                
                with col2:
                    st.markdown("**Main Risk Factors:**")
                    factors = risk_data.get("main_factors", {})
                    # Display as a bar chart
                    if factors:
                        factor_df = pd.DataFrame({
                            "Factor": list(factors.keys()),
                            "Weight": list(factors.values())
                        })
                        st.bar_chart(factor_df.set_index("Factor"))

elif page == "Mission Command":
    
    tab1, tab2 = st.tabs(["Create Mission", "AI Personnel Matching"])
    
    with tab1:
        st.markdown("### Define New Mission")
        with st.form("create_mission_form"):
            m_name = st.text_input("Mission Name")
            m_obj = st.text_input("Objective")
            m_intensity = st.selectbox("Intensity", ["Low", "Moderate", "High", "Critical"])
            m_req_skills = st.multiselect("Required Skills", ["Recon", "Communication", "Medical", "Leadership", "Drone", "Combat"])
            m_personnel_req = st.number_input("Personnel Required", min_value=1, value=2)
            
            submitted = st.form_submit_button("Create Mission")
            if submitted:
                payload = {
                    "name": m_name,
                    "objective": m_obj,
                    "intensity": m_intensity,
                    "required_skills": m_req_skills,
                    "personnel_required": m_personnel_req
                }
                res = fetch_data("/api/command/missions", method="POST", payload=payload)
                if res:
                    st.success(f"Mission {res['mission']['id']} created successfully!")
                    
    with tab2:
        st.markdown("### AI Matching")
        missions_data = fetch_data("/api/command/missions")
        if missions_data and "missions" in missions_data:
            mission_options = {m["id"]: f"{m['id']} - {m['name']}" for m in missions_data["missions"]}
            selected_mission = st.selectbox("Select Mission for Matching", list(mission_options.keys()), format_func=lambda x: mission_options[x])
            
            if st.button("Run AI Matching Engine"):
                with st.spinner("Analyzing personnel skills, risk factors, and availability..."):
                    match_res = fetch_data("/api/command/match", method="POST", payload={"mission_id": selected_mission})
                    if match_res and "recommendations" in match_res:
                        st.success("Matching Complete")
                        recommendations = match_res["recommendations"]
                        if recommendations:
                            st.dataframe(pd.DataFrame(recommendations), use_container_width=True)
                        else:
                            st.warning("No suitable personnel found.")


elif page == "Risk Simulation":
    st.markdown("### What-If Scenario Analysis")
    st.markdown("Simulate how different interventions affect a person's risk score.")
    
    personnel_data = fetch_data("/api/personnel")
    if personnel_data and "personnel" in personnel_data:
        personnel_options = {p["id"]: f"{p['id']} - {p['name']}" for p in personnel_data["personnel"]}
        selected_personnel = st.selectbox("Select Personnel", list(personnel_options.keys()), format_func=lambda x: personnel_options[x])
        
        col1, col2 = st.columns(2)
        with col1:
            rest_hours = st.slider("Additional Rest (Hours)", 0, 48, 8)
        with col2:
            workload_reduction = st.slider("Workload Reduction (%)", 0, 100, 20)
            
        if st.button("Run Simulation"):
            payload = {
                "personnel_id": selected_personnel,
                "rest_hours": rest_hours,
                "workload_reduction": workload_reduction
            }
            sim_res = fetch_data("/api/command/simulate", method="POST", payload=payload)
            if sim_res:
                st.info(sim_res.get("message", ""))
                
                c1, c2, c3 = st.columns(3)
                c1.metric("Current Risk", sim_res.get("current_risk"))
                c2.metric("Simulated Risk", sim_res.get("simulated_risk"), delta=sim_res.get("change"), delta_color="inverse")
                c3.metric("Change", sim_res.get("change"))


elif page == "Audit Logs":
    st.markdown("### Security & Action Audit Logs")
    logs_data = fetch_data("/api/security/audit")
    if logs_data and "logs" in logs_data:
        logs = logs_data["logs"]
        if logs:
            st.dataframe(pd.DataFrame(logs), use_container_width=True)
        else:
            st.info("No audit logs recorded yet.")
