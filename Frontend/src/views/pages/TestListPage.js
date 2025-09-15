import { useEffect, useState } from "react"
import axios from "axios"
import {
  CCard,
  CCardHeader,
  CCardBody,
  CTable,
  CTableHead,
  CTableRow,
  CTableHeaderCell,
  CTableBody,
  CTableDataCell,
  CButton,
  CBadge,
  CSpinner,
} from "@coreui/react"
import { Link } from "react-router-dom"

const TestListPage = () => {
  const [tests, setTests] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    axios
      .get("http://localhost:5000/api/tests")
      .then((res) => {
        console.log("📩 Tests fetched:", res.data)
        setTests(Array.isArray(res.data) ? res.data : [])
      })
      .catch((err) => console.error("❌ Error fetching tests:", err))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="p-3">
      <CCard>
        <CCardHeader>
          <h4 className="mb-0"> Liste des Tests</h4>
        </CCardHeader>
        <CCardBody>
          {loading ? (
            <div className="text-center">
              <CSpinner color="primary" />
            </div>
          ) : tests.length === 0 ? (
            <p className="text-center text-muted">Aucun test disponible.</p>
          ) : (
            <CTable hover responsive align="middle">
              <CTableHead color="light">
                <CTableRow>
                  <CTableHeaderCell>#</CTableHeaderCell>
                  <CTableHeaderCell>Titre</CTableHeaderCell>
                  <CTableHeaderCell>Durée</CTableHeaderCell>
                  <CTableHeaderCell>Date de Création</CTableHeaderCell>
                  <CTableHeaderCell>Actions</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {tests.map((test, index) => (
                  <CTableRow key={test._id}>
                    <CTableDataCell>
                      <CBadge color="secondary">{index + 1}</CBadge>
                    </CTableDataCell>
                    <CTableDataCell>{test.title}</CTableDataCell>
                    <CTableDataCell>
                      <CBadge color="info">{test.totalTime} min</CBadge>
                    </CTableDataCell>
                    <CTableDataCell>
                      {new Date(test.createdAt).toLocaleDateString()}{" "}
                      {new Date(test.createdAt).toLocaleTimeString()}
                    </CTableDataCell>
                    <CTableDataCell>
                      <Link to={`/submissions/${test._id}`}>
                        <CButton color="primary" size="sm">
                          Voir les Soumissions
                        </CButton>
                      </Link>
                    </CTableDataCell>
                  </CTableRow>
                ))}
              </CTableBody>
            </CTable>
          )}
        </CCardBody>
      </CCard>
    </div>
  )
}

export default TestListPage
