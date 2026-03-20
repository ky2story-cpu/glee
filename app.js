import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, query, where, getDocs } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Firebase 설정 (환경에 맞게 수정하세요)
const firebaseConfig = {
  apiKey: "AIzaSyDAFSdDpT_C2tNfn5dBZWVGRS-L867Y7lU",
  authDomain: "glee-3d282.firebaseapp.com",
  projectId: "glee-3d282",
  storageBucket: "glee-3d282.firebasestorage.app",
  messagingSenderId: "1035551247843",
  appId: "1:1035551247843:web:e54ff1b5ff65ea44b5e4d6",
  measurementId: "G-TM4DX2F76B"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// DOM 요소
const viewDateInput = document.getElementById('viewDate');
const todayBtn = document.getElementById('todayBtn');
const timetableBody = document.getElementById('timetableBody');
const modal = document.getElementById('reservationModal');
const closeBtn = document.querySelector('.close');
const bookBtn = document.getElementById('bookBtn');

// 상태 관리
let currentReservations = [];

// 초기화
document.addEventListener('DOMContentLoaded', () => {
    const today = new Date().toISOString().split('T')[0];
    viewDateInput.value = today;
    loadReservations();
});

// 이벤트 리스너
viewDateInput.addEventListener('change', loadReservations);
todayBtn.addEventListener('click', () => {
    viewDateInput.value = new Date().toISOString().split('T')[0];
    loadReservations();
});

closeBtn.onclick = () => modal.style.display = "none";
window.onclick = (event) => {
    if (event.target == modal) modal.style.display = "none";
};

// 시간 슬롯 생성 (09:00 ~ 22:00)
function renderTimetable() {
    timetableBody.innerHTML = '';
    const rooms = ['Room A', 'Room B'];
    
    for (let hour = 9; hour <= 21; hour++) {
        const timeStr = `${hour.toString().padStart(2, '0')}:00`;
        const row = document.createElement('tr');
        
        // 시간 열
        const timeCell = document.createElement('td');
        timeCell.textContent = `${timeStr} - ${(hour + 1).toString().padStart(2, '0')}:00`;
        row.appendChild(timeCell);
        
        // 각 방의 슬롯
        rooms.forEach(room => {
            const slot = document.createElement('td');
            slot.className = 'slot';
            slot.dataset.time = timeStr;
            slot.dataset.room = room;
            
            // 예약 확인
            const reservation = findReservation(room, timeStr);
            if (reservation) {
                slot.classList.add('reserved');
                slot.textContent = reservation.reserver;
            } else {
                slot.onclick = () => openModal(room, timeStr);
            }
            
            row.appendChild(slot);
        });
        
        timetableBody.appendChild(row);
    }
}

function findReservation(room, time) {
    return currentReservations.find(res => {
        return res.room === room && time >= res.startTime && time < res.endTime;
    });
}

async function loadReservations() {
    const date = viewDateInput.value;
    if (!date) return;

    try {
        const q = query(collection(db, "reservations"), where("date", "==", date));
        const querySnapshot = await getDocs(q);
        currentReservations = [];
        querySnapshot.forEach((doc) => {
            currentReservations.push(doc.data());
        });
        renderTimetable();
    } catch (e) {
        console.error("데이터 로드 실패: ", e);
        // Firebase 설정이 안 되어 있을 때를 대비한 모크 데이터 (데모용)
        if (e.message.includes('permission-denied') || e.message.includes('invalid-app-id')) {
            console.log("Firebase 설정이 필요합니다. 데모를 위해 빈 시간표를 출력합니다.");
            renderTimetable();
        }
    }
}

function openModal(room, time) {
    document.getElementById('modalDate').value = viewDateInput.value;
    document.getElementById('room').value = room;
    document.getElementById('startTime').value = time;
    
    // 기본 종료 시간은 1시간 뒤
    const [h, m] = time.split(':');
    const endH = (parseInt(h) + 1).toString().padStart(2, '0');
    document.getElementById('endTime').value = `${endH}:${m}`;
    
    modal.style.display = "block";
}

bookBtn.onclick = async () => {
    const reserver = document.getElementById('reserver').value;
    const date = document.getElementById('modalDate').value;
    const room = document.getElementById('room').value;
    const startTime = document.getElementById('startTime').value;
    const endTime = document.getElementById('endTime').value;

    if (!reserver || !startTime || !endTime) {
        alert("모든 필드를 입력해주세요.");
        return;
    }

    if (startTime >= endTime) {
        alert("종료 시간은 시작 시간보다 늦어야 합니다.");
        return;
    }

    // 중복 체크
    const isOverlapping = currentReservations.some(res => {
        return res.room === room && startTime < res.endTime && endTime > res.startTime;
    });

    if (isOverlapping) {
        alert("해당 시간에 이미 예약이 있습니다.");
        return;
    }

    try {
        await addDoc(collection(db, "reservations"), {
            reserver, date, room, startTime, endTime
        });
        alert("예약이 성공적으로 완료되었습니다!");
        modal.style.display = "none";
        document.getElementById('reserver').value = '';
        loadReservations();
    } catch (e) {
        console.error("예약 실패: ", e);
        alert("예약 처리 중 오류가 발생했습니다. Firebase 설정을 확인해주세요.");
    }
};