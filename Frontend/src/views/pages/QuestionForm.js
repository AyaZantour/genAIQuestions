import React, { useState } from 'react'
import axios from 'axios'
import {
  CForm, CFormLabel, CFormInput, CFormSelect, CButton,
  CCard, CCardBody, CContainer, CTable, CTableHead, CTableRow,
  CTableHeaderCell, CTableBody, CTableDataCell, CRow, CCol, CSpinner
} from '@coreui/react'

const DIFFICULTIES = ['facile', 'moyenne', 'difficile']

const QuestionForm = () => {
  const [formData, setFormData] = useState({
    jobTitle: '',
    type: '',
    category: '',
    numOptions: ''
  })

  const [difficultyConfig, setDifficultyConfig] = useState([{ difficulty: '', count: '' }])
  const [generatedQuestions, setGeneratedQuestions] = useState([])
  const [selectedQuestions, setSelectedQuestions] = useState([])
  const [loading, setLoading] = useState(false)
  const [refreshingIndex, setRefreshingIndex] = useState(null)
  const [error, setError] = useState(null)
  const [successMsg, setSuccessMsg] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData({ ...formData, [name]: value })
  }

  const handleRefreshQuestion = async (index) => {
    const oldQuestion = generatedQuestions[index]
    setRefreshingIndex(index)
    try {
      const res = await axios.post('http://localhost:5000/api/questions-ollama/refresh', {
        type: formData.type,
        difficulty: oldQuestion.difficulty,
        jobTitle: formData.jobTitle,
        category: formData.category,
        numOptions: formData.numOptions || 4
      })

      const newQuestion = res.data
      const updatedQuestions = [...generatedQuestions]
      updatedQuestions[index] = newQuestion
      setGeneratedQuestions(updatedQuestions)
    } catch (err) {
      console.error('❌ Erreur lors du rafraîchissement:', err)
      setError('Erreur lors du rafraîchissement de la question.')
    } finally {
      setRefreshingIndex(null)
    }
  }

  const handleRemoveQuestion = (index) => {
    const updated = [...generatedQuestions]
    updated.splice(index, 1)
    setGeneratedQuestions(updated)
  }

  const handleRemoveFromTest = (index) => {
    const updated = [...selectedQuestions]
    updated.splice(index, 1)
    setSelectedQuestions(updated)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccessMsg('')

    try {
      const difficultyMap = {}
      difficultyConfig.forEach(d => {
        difficultyMap[d.difficulty] = d.count
      })

      const res = await axios.post('http://localhost:5000/api/questions-ollama/generate', {
        ...formData,
        ...difficultyMap
      })

      setGeneratedQuestions(res.data)
    } catch (err) {
      console.error('❌ Erreur lors de la génération:', err)
      setError('Erreur lors de la récupération des questions.')
    } finally {
      setLoading(false)
    }
  }

  const handleFinalizeTest = async () => {
    try {
      const payload = {
        createdBy: "Admin",
        title: formData.jobTitle,
        selectedQuestions: selectedQuestions.map(q => ({
          text: q.text,
          type: q.type || formData.type,
          difficulty: q.difficulty,
          jobTitle: q.jobTitle || formData.jobTitle,
          category: q.category || formData.category,
          options: q.options || [],
          correctOptions: q.correctOptions || [],
          starterCode: q.starterCode || "",
          language: q.language || "",
          time: q.time || 5,
          _id: q._id
        })),
        totalTime: selectedQuestions.reduce((acc, q) => acc + (q.time || 0), 0),
        viewer: [],
      }

      await axios.post('http://localhost:5000/api/tests/create', payload)

      setSuccessMsg('✅ Test créé avec succès !')
      setGeneratedQuestions([])
      setSelectedQuestions([])
      setFormData({ jobTitle: '', type: '', category: '', numOptions: '' })
      setDifficultyConfig([{ difficulty: '', count: '' }])
      setError(null)
    } catch (err) {
      console.error('❌ Erreur lors de la création du test', err)
      setError('Erreur lors de la création du test.')
    }
  }

  return (
    <CContainer className="mt-4">
      {loading && (
        <p style={{ fontStyle: 'italic', color: '#007bff', marginBottom: '10px' }}>
          ⏳ Génération des questions en cours...
        </p>
      )}

      {successMsg && (
        <div className="mb-3">
          <CButton color="light" className="float-end" onClick={() => setSuccessMsg('')}>✖</CButton>
          <p style={{ background: '#d4edda', color: '#155724', padding: '10px', borderRadius: '4px' }}>
            {successMsg}
          </p>
        </div>
      )}

      <CRow>
        {/* FORM */}
        <CCol md={6}>
          <CCard>
            <CCardBody>
              <h4 className="mb-4">Configuration du test</h4>
              <CForm onSubmit={handleSubmit}>
                {/* Job Title */}
                <div className="mb-3">
                  <CFormLabel>Poste ciblé</CFormLabel>
                  <CFormInput name="jobTitle" value={formData.jobTitle} onChange={handleChange} required />
                </div>

                {/* Type */}
                <div className="mb-3">
                  <CFormLabel>Type de question</CFormLabel>
                  <CFormSelect name="type" value={formData.type} onChange={handleChange} required>
                    <option value="">-- Sélectionner --</option>
                    <option value="qcm_radio">QCM (choix unique)</option>
                    <option value="qcm_checkbox">QCM (choix multiples)</option>
                    <option value="vf">Vrai / Faux</option>
                    <option value="libre">Réponse libre</option>
                    <option value="code">Code à exécuter</option>
                  </CFormSelect>
                </div>

                {/* Category */}
                <div className="mb-3">
                  <CFormLabel>Catégorie</CFormLabel>
                  <CFormInput name="category" value={formData.category} onChange={handleChange} required />
                </div>

                {/* Num Options */}
                {(formData.type === 'qcm_radio' || formData.type === 'qcm_checkbox') && (
                  <div className="mb-3">
                    <CFormLabel>Nombre d'options</CFormLabel>
                    <CFormInput type="number" name="numOptions" value={formData.numOptions} onChange={handleChange} min={2} max={5} required />
                  </div>
                )}

                {/* Difficulty */}
                <div className="mb-3">
                  <CFormLabel>Difficultés</CFormLabel>
                  {difficultyConfig.map((row, index) => (
                    <div key={index} className="d-flex align-items-center mb-2 gap-2">
                      <CFormSelect
                        value={row.difficulty}
                        onChange={(e) => {
                          const updated = [...difficultyConfig]
                          updated[index].difficulty = e.target.value
                          setDifficultyConfig(updated)
                        }}
                        style={{ width: '150px' }}
                      >
                        <option value="">-- Choisir --</option>
                        {DIFFICULTIES.map(diff => (
                          <option key={diff} value={diff}>{diff}</option>
                        ))}
                      </CFormSelect>

                      <CFormInput
                        type="number"
                        min={1}
                        value={row.count}
                        onChange={(e) => {
                          const updated = [...difficultyConfig]
                          updated[index].count = parseInt(e.target.value)
                          setDifficultyConfig(updated)
                        }}
                        style={{ width: '100px' }}
                      />

                      {index === 0 && difficultyConfig.length < 3 && (
                        <CButton color="secondary" size="sm" onClick={() => {
                          const used = difficultyConfig.map(d => d.difficulty)
                          const next = DIFFICULTIES.find(d => !used.includes(d))
                          if (next) setDifficultyConfig([...difficultyConfig, { difficulty: next, count: 1 }])
                        }}>➕</CButton>
                      )}

                      {index > 0 && (
                        <CButton color="danger" size="sm" onClick={() => {
                          const updated = [...difficultyConfig]
                          updated.splice(index, 1)
                          setDifficultyConfig(updated)
                        }}>❌</CButton>
                      )}
                    </div>
                  ))}
                </div>

                <CButton type="submit" color="primary">Générer les questions</CButton>
              </CForm>
            </CCardBody>
          </CCard>
        </CCol>

        {/* GENERATED QUESTIONS */}
        {generatedQuestions.length > 0 && (
          <CCol md={6}>
            <CCard>
              <CCardBody>
                <h4>Questions générées</h4>
                {error && <p style={{ color: 'red' }}>{error}</p>}

                <CTable striped bordered responsive>
                  <CTableHead>
                    <CTableRow>
                      <CTableHeaderCell>#</CTableHeaderCell>
                      <CTableHeaderCell>Question</CTableHeaderCell>
                      <CTableHeaderCell>Difficulté</CTableHeaderCell>
                      <CTableHeaderCell>Type</CTableHeaderCell>
                      <CTableHeaderCell>Options</CTableHeaderCell>
                      <CTableHeaderCell>Bonne(s) réponse(s)</CTableHeaderCell>
                      <CTableHeaderCell>Durée</CTableHeaderCell>
                      <CTableHeaderCell>Actions</CTableHeaderCell>
                    </CTableRow>
                  </CTableHead>
                  <CTableBody>
                    {generatedQuestions.map((q, index) => (
                      <CTableRow key={index}>
                        <CTableDataCell>{index + 1}</CTableDataCell>
                        <CTableDataCell>{q.text}</CTableDataCell>
                        <CTableDataCell>{q.difficulty}</CTableDataCell>
                        <CTableDataCell>{q.type}</CTableDataCell>
                        <CTableDataCell>
                          {q.options && q.options.length > 0
                            ? q.options.map((opt, i) => <div key={i}>- {opt}</div>)
                            : 'N/A'}
                        </CTableDataCell>
                        <CTableDataCell>
                          {q.correctOptions && q.correctOptions.length > 0
                            ? q.correctOptions.map((opt, i) => <div key={i}>✔ {opt}</div>)
                            : 'N/A'}
                        </CTableDataCell>
                        <CTableDataCell>{q.time || 0} min</CTableDataCell>
                        <CTableDataCell>
                          <CButton color="danger" size="sm" className="me-2" onClick={() => handleRemoveQuestion(index)}>❌</CButton>
                          {refreshingIndex === index ? (
                            <CSpinner size="sm" color="warning" />
                          ) : (
                            <CButton color="warning" size="sm" onClick={() => handleRefreshQuestion(index)}>🔄</CButton>
                          )}
                        </CTableDataCell>
                      </CTableRow>
                    ))}
                  </CTableBody>
                </CTable>

                <div className="text-end mt-3">
                  <CButton
                    color="success"
                    onClick={() => {
                      const uniqueToAdd = generatedQuestions.filter(
                        (q) => !selectedQuestions.some((sel) => sel._id === q._id)
                      )
                      setSelectedQuestions([...selectedQuestions, ...uniqueToAdd])
                    }}
                  >
                    ✅ Ajouter toutes les questions au test
                  </CButton>
                </div>
              </CCardBody>
            </CCard>
          </CCol>
        )}
      </CRow>

      {/* FINAL TEST */}
      {selectedQuestions.length > 0 && (
        <CCard className="mt-4">
          <CCardBody>
            <h5>Contenu du test</h5>
            <CTable striped bordered responsive>
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>#</CTableHeaderCell>
                  <CTableHeaderCell>Question</CTableHeaderCell>
                  <CTableHeaderCell>Durée</CTableHeaderCell>
                  <CTableHeaderCell>Actions</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {selectedQuestions.map((q, index) => (
                  <CTableRow key={index}>
                    <CTableDataCell>{index + 1}</CTableDataCell>
                    <CTableDataCell>{q.text}</CTableDataCell>
                    <CTableDataCell>{q.time || 0} min</CTableDataCell>
                    <CTableDataCell>
                      <CButton color="danger" size="sm" onClick={() => handleRemoveFromTest(index)}>❌ Retirer</CButton>
                    </CTableDataCell>
                  </CTableRow>
                ))}
              </CTableBody>
            </CTable>

            <p className="mt-3"><strong>Durée totale :</strong> {selectedQuestions.reduce((acc, q) => acc + (q.time || 0), 0)} min</p>

            <CButton color="primary" onClick={handleFinalizeTest}>✅ Finaliser le test</CButton>
          </CCardBody>
        </CCard>
      )}
    </CContainer>
  )
}

export default QuestionForm
